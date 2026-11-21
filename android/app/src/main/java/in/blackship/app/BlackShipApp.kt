package in.blackship.app

import android.app.Application

class BlackShipApp : Application() {
    override fun onCreate() {
        super.onCreate()
        // Initialization for Firebase, crash reporting, and local caches
    }
}
