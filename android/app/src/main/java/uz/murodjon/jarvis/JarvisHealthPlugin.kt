package uz.murodjon.jarvis

import android.content.Intent
import android.net.Uri
import androidx.activity.result.ActivityResult
import androidx.health.connect.client.HealthConnectClient
import androidx.health.connect.client.PermissionController
import androidx.health.connect.client.permission.HealthPermission
import androidx.health.connect.client.records.*
import androidx.health.connect.client.request.ReadRecordsRequest
import androidx.health.connect.client.time.TimeRangeFilter
import com.getcapacitor.JSArray
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.ActivityCallback
import com.getcapacitor.annotation.CapacitorPlugin
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch
import java.time.Duration
import java.time.Instant
import kotlin.reflect.KClass

/**
 * JARVIS · Salomatlik: Android Health Connect orqali soat/bilaguzuk ma'lumotlari
 * (Huawei Health, dFit, G Band va boshqa ilovalar Health Connect'ga yozgan ma'lumotlar).
 */
@CapacitorPlugin(name = "JHealth")
class JarvisHealthPlugin : Plugin() {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main.immediate)
    private val contract = PermissionController.createRequestPermissionResultContract()

    private val TYPES: Map<String, KClass<out Record>> = linkedMapOf(
        "steps" to StepsRecord::class, "heartRate" to HeartRateRecord::class, "restingHeartRate" to RestingHeartRateRecord::class,
        "spo2" to OxygenSaturationRecord::class, "bloodPressure" to BloodPressureRecord::class, "sleep" to SleepSessionRecord::class,
        "calories" to ActiveCaloriesBurnedRecord::class, "distance" to DistanceRecord::class, "weight" to WeightRecord::class,
        "temperature" to BodyTemperatureRecord::class, "hrv" to HeartRateVariabilityRmssdRecord::class, "glucose" to BloodGlucoseRecord::class,
        "exercise" to ExerciseSessionRecord::class, "respiratoryRate" to RespiratoryRateRecord::class
    )
    private fun allPerms(): Set<String> = TYPES.values.map { HealthPermission.getReadPermission(it) }.toSet()

    private fun client(): HealthConnectClient? =
        if (HealthConnectClient.getSdkStatus(context) == HealthConnectClient.SDK_AVAILABLE) HealthConnectClient.getOrCreate(context) else null

    private fun label(pkg: String): String = try { context.packageManager.getApplicationLabel(context.packageManager.getApplicationInfo(pkg, 0)).toString() } catch (e: Exception) { pkg }

    @PluginMethod
    fun status(call: PluginCall) {
        val st = HealthConnectClient.getSdkStatus(context)
        val o = JSObject()
        o.put("available", st == HealthConnectClient.SDK_AVAILABLE)
        o.put("needsUpdate", st == HealthConnectClient.SDK_UNAVAILABLE_PROVIDER_UPDATE_REQUIRED)
        val c = client()
        if (c == null) { o.put("granted", JSArray()); call.resolve(o); return }
        scope.launch {
            try {
                val g = c.permissionController.getGrantedPermissions()
                val a = JSArray(); for ((k, v) in TYPES) if (g.contains(HealthPermission.getReadPermission(v))) a.put(k)
                o.put("granted", a); call.resolve(o)
            } catch (e: Exception) { o.put("error", e.message); call.resolve(o) }
        }
    }

    @PluginMethod
    fun request(call: PluginCall) {
        val c = client()
        if (c == null) { call.resolve(JSObject().put("error", "no_health_connect")); return }
        scope.launch {
            try {
                val g = c.permissionController.getGrantedPermissions()
                if (g.containsAll(allPerms())) { status(call); return@launch }
                startActivityForResult(call, contract.createIntent(context, allPerms()), "onPerm")
            } catch (e: Exception) { call.resolve(JSObject().put("error", e.message)) }
        }
    }

    @ActivityCallback
    private fun onPerm(call: PluginCall?, result: ActivityResult) { if (call != null) status(call) }

    @PluginMethod
    fun open(call: PluginCall) {
        try {
            val w = call.getString("which", "settings")
            val i = if (w == "install") Intent(Intent.ACTION_VIEW, Uri.parse("market://details?id=com.google.android.apps.healthdata"))
                    else Intent(HealthConnectClient.ACTION_HEALTH_CONNECT_SETTINGS)
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK); context.startActivity(i); call.resolve(JSObject().put("ok", true))
        } catch (e: Exception) {
            try { val i = Intent(Intent.ACTION_VIEW, Uri.parse("https://play.google.com/store/apps/details?id=com.google.android.apps.healthdata")); i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK); context.startActivity(i); call.resolve(JSObject().put("ok", true)) }
            catch (x: Exception) { call.resolve(JSObject().put("error", x.message)) }
        }
    }

    /** Oxirgi N soatdagi ma'lumotlar xulosasi. */
    @PluginMethod
    fun read(call: PluginCall) {
        val c = client()
        if (c == null) { call.resolve(JSObject().put("error", "no_health_connect")); return }
        val hours = call.getInt("hours", 24) ?: 24
        scope.launch(Dispatchers.IO) {
            val o = JSObject(); val src = mutableSetOf<String>()
            try {
                val granted = c.permissionController.getGrantedPermissions()
                val end = Instant.now(); val tr = TimeRangeFilter.between(end.minus(Duration.ofHours(hours.toLong())), end)
                val trSleep = TimeRangeFilter.between(end.minus(Duration.ofHours(36)), end)
                suspend fun <T : Record> rr(k: KClass<T>, f: TimeRangeFilter = tr): List<T> =
                    if (granted.contains(HealthPermission.getReadPermission(k))) try {
                        c.readRecords(ReadRecordsRequest(k, f, pageSize = 2000)).records.also { l -> l.forEach { src.add(it.metadata.dataOrigin.packageName) } }
                    } catch (e: Exception) { emptyList() } else emptyList()

                val steps = rr(StepsRecord::class); if (steps.isNotEmpty()) o.put("steps", steps.sumOf { it.count })
                val hr = rr(HeartRateRecord::class).flatMap { it.samples }.sortedBy { it.time }
                if (hr.isNotEmpty()) { val b = hr.map { it.beatsPerMinute }
                    o.put("hr", JSObject().put("last", hr.last().beatsPerMinute).put("at", hr.last().time.toEpochMilli()).put("min", b.minOrNull()).put("max", b.maxOrNull()).put("avg", b.average().toInt()).put("n", b.size)) }
                rr(RestingHeartRateRecord::class).maxByOrNull { it.time }?.let { o.put("restingHr", it.beatsPerMinute) }
                rr(OxygenSaturationRecord::class).maxByOrNull { it.time }?.let { o.put("spo2", JSObject().put("v", it.percentage.value).put("at", it.time.toEpochMilli())) }
                rr(BloodPressureRecord::class).maxByOrNull { it.time }?.let { o.put("bp", JSObject().put("sys", it.systolic.inMillimetersOfMercury.toInt()).put("dia", it.diastolic.inMillimetersOfMercury.toInt()).put("at", it.time.toEpochMilli())) }
                rr(SleepSessionRecord::class, trSleep).maxByOrNull { it.endTime }?.let { s ->
                    val stages = JSObject(); s.stages.groupBy { it.stage }.forEach { (st, l) -> stages.put(st.toString(), l.sumOf { Duration.between(it.startTime, it.endTime).toMinutes() }) }
                    o.put("sleep", JSObject().put("min", Duration.between(s.startTime, s.endTime).toMinutes()).put("start", s.startTime.toEpochMilli()).put("end", s.endTime.toEpochMilli()).put("stages", stages)) }
                val cal = rr(ActiveCaloriesBurnedRecord::class); if (cal.isNotEmpty()) o.put("calories", cal.sumOf { it.energy.inKilocalories }.toInt())
                val dist = rr(DistanceRecord::class); if (dist.isNotEmpty()) o.put("distanceM", dist.sumOf { it.distance.inMeters }.toInt())
                rr(WeightRecord::class, TimeRangeFilter.between(end.minus(Duration.ofDays(60)), end)).maxByOrNull { it.time }?.let { o.put("weightKg", it.weight.inKilograms) }
                rr(BodyTemperatureRecord::class).maxByOrNull { it.time }?.let { o.put("tempC", it.temperature.inCelsius) }
                rr(HeartRateVariabilityRmssdRecord::class).maxByOrNull { it.time }?.let { o.put("hrv", it.heartRateVariabilityMillis) }
                rr(BloodGlucoseRecord::class).maxByOrNull { it.time }?.let { o.put("glucose", it.level.inMillimolesPerLiter) }
                rr(RespiratoryRateRecord::class).maxByOrNull { it.time }?.let { o.put("resp", it.rate) }
                val ex = rr(ExerciseSessionRecord::class, TimeRangeFilter.between(end.minus(Duration.ofDays(3)), end)).sortedByDescending { it.startTime }.take(5)
                if (ex.isNotEmpty()) { val a = JSArray(); ex.forEach { a.put(JSObject().put("type", it.exerciseType).put("title", it.title ?: "").put("min", Duration.between(it.startTime, it.endTime).toMinutes()).put("start", it.startTime.toEpochMilli())) }; o.put("exercise", a) }
                val sa = JSArray(); src.filter { it != context.packageName }.forEach { sa.put(label(it)) }; o.put("sources", sa)
                val ga = JSArray(); for ((k, v) in TYPES) if (granted.contains(HealthPermission.getReadPermission(v))) ga.put(k); o.put("granted", ga)
                o.put("hours", hours)
            } catch (e: Exception) { o.put("error", e.message) }
            call.resolve(o)
        }
    }
}
