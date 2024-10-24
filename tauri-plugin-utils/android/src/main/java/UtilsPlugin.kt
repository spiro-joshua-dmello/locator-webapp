package com.spiro.android.plugin.utils

import android.net.Uri
import android.app.Activity
import android.content.Intent
import android.content.Context
import app.tauri.annotation.Command
import app.tauri.annotation.InvokeArg
import app.tauri.annotation.TauriPlugin
import app.tauri.plugin.JSObject
import app.tauri.plugin.Plugin
import app.tauri.plugin.Invoke

@InvokeArg
class NavigateArgs {
  var lat: String? = null
  var lon: String? = null
}

@TauriPlugin
class UtilsPlugin(private val activity: Activity): Plugin(activity) {
    // private val implementation = Example()

    @Command
    fun navigate(invoke: Invoke) {
        val args = invoke.parseArgs(NavigateArgs::class.java);

        val gmmIntentUri = Uri.parse("google.navigation:q=" + args.lat + "," + args.lon);

        val navigationIntent = Intent.createChooser(Intent(Intent.ACTION_VIEW, gmmIntentUri), null);
        navigationIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK);

        activity.applicationContext?.startActivity(navigationIntent);
    }
}
