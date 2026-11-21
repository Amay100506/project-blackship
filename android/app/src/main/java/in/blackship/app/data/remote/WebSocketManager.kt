package in.blackship.app.data.remote

import android.util.Log
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.SharedFlow
import kotlinx.coroutines.flow.asSharedFlow
import kotlinx.coroutines.launch
import okhttp3.*
import org.json.JSONObject
import java.util.concurrent.TimeUnit

class WebSocketManager(
    private val serverUrl: String = "ws://10.0.2.2:8000/ws"
) {
    private val client = OkHttpClient.Builder()
        .readTimeout(0, TimeUnit.MILLISECONDS)
        .build()

    private var webSocket: WebSocket? = null
    private val scope = CoroutineScope(Dispatchers.IO)

    private val _events = MutableSharedFlow<JSONObject>(extraBufferCapacity = 64)
    val events: SharedFlow<JSONObject> = _events.asSharedFlow()

    fun connect(token: String, groupId: String? = null) {
        val urlBuilder = StringBuilder(serverUrl)
            .append("?token=").append(token)
        if (groupId != null) {
            urlBuilder.append("&group_id=").append(groupId)
        }

        val request = Request.Builder()
            .url(urlBuilder.toString())
            .build()

        webSocket = client.newWebSocket(request, object : WebSocketListener() {
            override fun onOpen(webSocket: WebSocket, response: Response) {
                Log.d("WebSocket", "Connected to Black Ship real-time gateway")
            }

            override fun onMessage(webSocket: WebSocket, text: String) {
                try {
                    val json = JSONObject(text)
                    scope.launch { _events.emit(json) }
                } catch (e: Exception) {
                    Log.e("WebSocket", "Failed to parse incoming payload: $text", e)
                }
            }

            override fun onFailure(webSocket: WebSocket, t: Throwable, response: Response?) {
                Log.w("WebSocket", "Connection failure: ${t.message}")
            }
        })
    }

    fun sendLocationUpdate(groupId: String, lat: Double, lng: Double, bearing: Float, speed: Float) {
        val payload = JSONObject().apply {
            put("event", "LOCATION_UPDATE")
            put("group_id", groupId)
            put("lat", lat)
            put("lng", lng)
            put("bearing", bearing)
            put("speed", speed)
        }
        webSocket?.send(payload.toString())
    }

    fun disconnect() {
        webSocket?.close(1000, "User disconnected")
        webSocket = null
    }
}
