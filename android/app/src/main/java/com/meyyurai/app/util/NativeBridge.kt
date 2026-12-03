package com.meyyurai.app.util

import android.Manifest
import android.annotation.SuppressLint
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.location.Location
import android.location.LocationManager
import android.net.Uri
import android.webkit.JavascriptInterface
import androidx.browser.customtabs.CustomTabsIntent
import androidx.core.content.ContextCompat
import org.json.JSONObject

class NativeBridge(private val context: Context) {

    @JavascriptInterface
    fun isNativeAndroid(): Boolean = true

    @JavascriptInterface
    fun dial(phoneNumber: String) {
        openDialer(context, phoneNumber)
    }

    @JavascriptInterface
    fun shareText(message: String) {
        sharePlainText(context, message)
    }

    @JavascriptInterface
    fun shareSms(phoneNumber: String, message: String) {
        sendSmsIntent(context, phoneNumber, message)
    }

    @JavascriptInterface
    fun openExternal(url: String) {
        openInCustomTab(context, url)
    }

    @JavascriptInterface
    fun getCurrentCoordinatesJson(): String {
        val loc = readBestLocation(context)
        return if (loc != null) {
            JSONObject().apply {
                put("latitude", loc.latitude)
                put("longitude", loc.longitude)
                put("accuracy", loc.accuracy.toDouble())
            }.toString()
        } else {
            ""
        }
    }

    companion object {
        fun openDialer(context: Context, phoneNumber: String) {
            val cleaned = phoneNumber.filter { it.isDigit() || it == '+' }
            if (cleaned.isEmpty()) return
            val intent = Intent(Intent.ACTION_DIAL, Uri.parse("tel:$cleaned")).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            runCatching { context.startActivity(intent) }
        }

        fun sendSmsIntent(context: Context, phoneNumber: String, body: String) {
            val cleaned = phoneNumber.filter { it.isDigit() || it == '+' || it == ',' }
            val uri = Uri.parse("smsto:$cleaned")
            val intent = Intent(Intent.ACTION_SENDTO, uri).apply {
                putExtra("sms_body", body)
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            runCatching { context.startActivity(intent) }
        }

        fun sharePlainText(context: Context, text: String) {
            val sendIntent = Intent(Intent.ACTION_SEND).apply {
                type = "text/plain"
                putExtra(Intent.EXTRA_TEXT, text)
            }
            val chooser = Intent.createChooser(sendIntent, "Share Emergency Alert").apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            runCatching { context.startActivity(chooser) }
        }

        fun openInCustomTab(context: Context, url: String) {
            val parsed = runCatching { Uri.parse(url) }.getOrNull() ?: return
            val customTabs = CustomTabsIntent.Builder()
                .setShowTitle(true)
                .build()
            customTabs.intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            runCatching {
                customTabs.launchUrl(context, parsed)
            }.onFailure {
                val browserIntent = Intent(Intent.ACTION_VIEW, parsed).apply {
                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                }
                runCatching { context.startActivity(browserIntent) }
            }
        }

        @SuppressLint("MissingPermission")
        fun readBestLocation(context: Context): Location? {
            val hasFine = ContextCompat.checkSelfPermission(
                context,
                Manifest.permission.ACCESS_FINE_LOCATION,
            ) == PackageManager.PERMISSION_GRANTED
            val hasCoarse = ContextCompat.checkSelfPermission(
                context,
                Manifest.permission.ACCESS_COARSE_LOCATION,
            ) == PackageManager.PERMISSION_GRANTED

            if (!hasFine && !hasCoarse) return null

            val lm = context.getSystemService(Context.LOCATION_SERVICE) as? LocationManager
                ?: return null

            val providers = lm.getProviders(true)
            var best: Location? = null
            for (provider in providers) {
                val candidate = runCatching { lm.getLastKnownLocation(provider) }.getOrNull() ?: continue
                if (best == null || candidate.accuracy < best.accuracy) {
                    best = candidate
                }
            }
            return best
        }
    }
}
