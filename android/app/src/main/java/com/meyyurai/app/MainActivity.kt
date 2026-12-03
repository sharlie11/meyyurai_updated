package com.meyyurai.app

import android.Manifest
import android.annotation.SuppressLint
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Bundle
import android.webkit.CookieManager
import android.webkit.GeolocationPermissions
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material.icons.filled.Shield
import androidx.compose.material.icons.filled.Usb
import androidx.compose.material.icons.filled.Warning
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.core.content.ContextCompat
import com.meyyurai.app.ui.components.EmergencyQuickSheet
import com.meyyurai.app.ui.theme.MeyyuraiEmergency
import com.meyyurai.app.ui.theme.MeyyuraiMobileTheme
import com.meyyurai.app.ui.theme.MeyyuraiTeal
import com.meyyurai.app.util.NativeBridge

class MainActivity : ComponentActivity() {

    private var webViewRef: WebView? = null
    private var fileUploadCallback: ValueCallback<Array<Uri>>? = null
    private var pendingGeoOrigin: String? = null
    private var pendingGeoCallback: GeolocationPermissions.Callback? = null

    private val fileChooserLauncher = registerForActivityResult(
        ActivityResultContracts.StartActivityForResult(),
    ) { result ->
        val uris = WebChromeClient.FileChooserParams.parseResult(result.resultCode, result.data)
        fileUploadCallback?.onReceiveValue(uris)
        fileUploadCallback = null
    }

    private val locationPermissionLauncher = registerForActivityResult(
        ActivityResultContracts.RequestMultiplePermissions(),
    ) { permissions ->
        val granted = permissions[Manifest.permission.ACCESS_FINE_LOCATION] == true ||
            permissions[Manifest.permission.ACCESS_COARSE_LOCATION] == true
        pendingGeoCallback?.invoke(pendingGeoOrigin, granted, false)
        pendingGeoCallback = null
        pendingGeoOrigin = null
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        setContent {
            MeyyuraiMobileTheme {
                MeyyuraiMobileRoot(
                    initialUrl = resolveStartUrl(intent),
                    onRequestLocationPermissions = { requestLocationPermissions() },
                    onWebViewReady = { webViewRef = it },
                )
            }
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        val callbackUrl = resolveAuthCallbackUrl(intent)
        if (callbackUrl != null) {
            webViewRef?.loadUrl(callbackUrl)
        }
    }

    private fun resolveStartUrl(intent: Intent?): String {
        return resolveAuthCallbackUrl(intent) ?: BuildConfig.MEYYURAI_WEB_URL
    }

    private fun resolveAuthCallbackUrl(intent: Intent?): String? {
        val data = intent?.data ?: return null
        if (data.scheme == "meyyurai" && data.host == "auth") {
            val base = BuildConfig.MEYYURAI_WEB_URL.trimEnd('/')
            val query = data.encodedQuery?.let { "?$it" }.orEmpty()
            val fragment = data.encodedFragment?.let { "#$it" }.orEmpty()
            return "$base/auth/callback$query$fragment"
        }
        return null
    }

    private fun requestLocationPermissions() {
        locationPermissionLauncher.launch(
            arrayOf(
                Manifest.permission.ACCESS_FINE_LOCATION,
                Manifest.permission.ACCESS_COARSE_LOCATION,
            ),
        )
    }

    @OptIn(ExperimentalMaterial3Api::class)
    @SuppressLint("SetJavaScriptEnabled")
    @Composable
    private fun MeyyuraiMobileRoot(
        initialUrl: String,
        onRequestLocationPermissions: () -> Unit,
        onWebViewReady: (WebView) -> Unit,
    ) {
        var progress by remember { mutableIntStateOf(0) }
        var hasLoadError by remember { mutableStateOf(false) }
        var loadErrorMessage by remember { mutableStateOf("") }
        var showSosSheet by remember { mutableStateOf(false) }
        var canGoBack by remember { mutableStateOf(false) }

        BackHandler(enabled = canGoBack) {
            webViewRef?.goBack()
        }

        Scaffold(
            topBar = {
                TopAppBar(
                    colors = TopAppBarDefaults.topAppBarColors(
                        containerColor = MeyyuraiTeal,
                        titleContentColor = Color.White,
                        actionIconContentColor = Color.White,
                    ),
                    title = {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                        ) {
                            Icon(Icons.Default.Shield, contentDescription = null)
                            Column {
                                Text(
                                    text = "Meyyurai",
                                    style = MaterialTheme.typography.titleMedium,
                                    fontWeight = FontWeight.Bold,
                                )
                                Text(
                                    text = "Safety, Rights & Legal Guidance",
                                    style = MaterialTheme.typography.labelSmall,
                                    color = Color.White.copy(alpha = 0.85f),
                                )
                            }
                        }
                    },
                    actions = {
                        Button(
                            onClick = { showSosSheet = true },
                            colors = ButtonDefaults.buttonColors(
                                containerColor = MeyyuraiEmergency,
                                contentColor = Color.White,
                            ),
                            shape = RoundedCornerShape(20.dp),
                            modifier = Modifier.padding(end = 4.dp),
                        ) {
                            Icon(Icons.Default.Warning, contentDescription = "SOS")
                            Spacer(Modifier.width(4.dp))
                            Text("SOS 112", fontWeight = FontWeight.Bold)
                        }
                        IconButton(
                            onClick = {
                                hasLoadError = false
                                webViewRef?.reload()
                            },
                        ) {
                            Icon(Icons.Default.Refresh, contentDescription = "Reload")
                        }
                    },
                )
            },
        ) { innerPadding ->
            Column(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(innerPadding)
                    .background(MaterialTheme.colorScheme.background),
            ) {
                if (progress in 1..99) {
                    LinearProgressIndicator(
                        progress = { progress / 100f },
                        modifier = Modifier.fillMaxWidth(),
                        color = MeyyuraiTeal,
                    )
                }

                Box(modifier = Modifier.weight(1f).fillMaxWidth()) {
                    AndroidView(
                        modifier = Modifier.fillMaxSize(),
                        factory = { ctx ->
                            WebView(ctx).apply {
                                CookieManager.getInstance().setAcceptCookie(true)
                                CookieManager.getInstance().setAcceptThirdPartyCookies(this, true)

                                settings.apply {
                                    javaScriptEnabled = true
                                    domStorageEnabled = true
                                    databaseEnabled = true
                                    setGeolocationEnabled(true)
                                    allowFileAccess = true
                                    cacheMode = WebSettings.LOAD_DEFAULT
                                    useWideViewPort = true
                                    loadWithOverviewMode = true
                                }

                                addJavascriptInterface(NativeBridge(ctx), "MeyyuraiAndroid")

                                webChromeClient = object : WebChromeClient() {
                                    override fun onProgressChanged(view: WebView?, newProgress: Int) {
                                        progress = newProgress
                                    }

                                    override fun onGeolocationPermissionsShowPrompt(
                                        origin: String?,
                                        callback: GeolocationPermissions.Callback?,
                                    ) {
                                        val hasFine = ContextCompat.checkSelfPermission(
                                            ctx,
                                            Manifest.permission.ACCESS_FINE_LOCATION,
                                        ) == PackageManager.PERMISSION_GRANTED
                                        val hasCoarse = ContextCompat.checkSelfPermission(
                                            ctx,
                                            Manifest.permission.ACCESS_COARSE_LOCATION,
                                        ) == PackageManager.PERMISSION_GRANTED

                                        if (hasFine || hasCoarse) {
                                            callback?.invoke(origin, true, false)
                                        } else {
                                            pendingGeoOrigin = origin
                                            pendingGeoCallback = callback
                                            onRequestLocationPermissions()
                                        }
                                    }

                                    override fun onShowFileChooser(
                                        webView: WebView?,
                                        filePathCallback: ValueCallback<Array<Uri>>?,
                                        fileChooserParams: FileChooserParams?,
                                    ): Boolean {
                                        fileUploadCallback?.onReceiveValue(null)
                                        fileUploadCallback = filePathCallback
                                        val chooserIntent = fileChooserParams?.createIntent()
                                            ?: Intent(Intent.ACTION_GET_CONTENT).apply {
                                                type = "*/*"
                                                addCategory(Intent.CATEGORY_OPENABLE)
                                            }
                                        return runCatching {
                                            fileChooserLauncher.launch(chooserIntent)
                                            true
                                        }.getOrElse {
                                            fileUploadCallback = null
                                            false
                                        }
                                    }
                                }

                                webViewClient = object : WebViewClient() {
                                    override fun onPageFinished(view: WebView?, url: String?) {
                                        canGoBack = view?.canGoBack() == true
                                    }

                                    override fun onReceivedError(
                                        view: WebView?,
                                        request: WebResourceRequest?,
                                        error: WebResourceError?,
                                    ) {
                                        if (request?.isForMainFrame == true) {
                                            hasLoadError = true
                                            loadErrorMessage =
                                                error?.description?.toString() ?: "Server unreachable"
                                        }
                                    }

                                    override fun shouldOverrideUrlLoading(
                                        view: WebView?,
                                        request: WebResourceRequest?,
                                    ): Boolean {
                                        val uri = request?.url ?: return false
                                        val urlStr = uri.toString()
                                        val scheme = uri.scheme?.lowercase().orEmpty()

                                        if (scheme == "tel") {
                                            NativeBridge.openDialer(ctx, urlStr)
                                            return true
                                        }
                                        if (scheme == "sms" || scheme == "smsto") {
                                            NativeBridge.sendSmsIntent(
                                                ctx,
                                                uri.schemeSpecificPart ?: "",
                                                uri.getQueryParameter("body").orEmpty(),
                                            )
                                            return true
                                        }
                                        if (scheme == "mailto" || scheme == "whatsapp") {
                                            runCatching {
                                                ctx.startActivity(
                                                    Intent(Intent.ACTION_VIEW, uri).apply {
                                                        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                                                    },
                                                )
                                            }
                                            return true
                                        }

                                        val host = uri.host?.lowercase().orEmpty()
                                        val isLocalHost = host == "localhost" || host == "127.0.0.1"
                                        val isGoogleAuth = host.contains("accounts.google.com") ||
                                            (host.contains("supabase.co") && urlStr.contains("provider=google"))

                                        if (isGoogleAuth) {
                                            NativeBridge.openInCustomTab(ctx, urlStr)
                                            return true
                                        }

                                        if (!isLocalHost &&
                                            !host.contains("openstreetmap.org") &&
                                            scheme in listOf("http", "https") &&
                                            !urlStr.startsWith(BuildConfig.MEYYURAI_WEB_URL)
                                        ) {
                                            NativeBridge.openInCustomTab(ctx, urlStr)
                                            return true
                                        }

                                        return false
                                    }
                                }

                                loadUrl(initialUrl)
                                onWebViewReady(this)
                            }
                        },
                    )

                    if (hasLoadError) {
                        UsbConnectionFallbackOverlay(
                            webUrl = BuildConfig.MEYYURAI_WEB_URL,
                            errorDetail = loadErrorMessage,
                            onRetry = {
                                hasLoadError = false
                                webViewRef?.loadUrl(BuildConfig.MEYYURAI_WEB_URL)
                            },
                            onOpenEmergencySheet = { showSosSheet = true },
                        )
                    }
                }
            }
        }

        if (showSosSheet) {
            EmergencyQuickSheet(
                onDismiss = { showSosSheet = false },
                onRequestLocationPermission = onRequestLocationPermissions,
            )
        }
    }
}

@Composable
private fun UsbConnectionFallbackOverlay(
    webUrl: String,
    errorDetail: String,
    onRetry: () -> Unit,
    onOpenEmergencySheet: () -> Unit,
) {
    Surface(
        color = MaterialTheme.colorScheme.background,
        modifier = Modifier.fillMaxSize(),
    ) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(24.dp),
            verticalArrangement = Arrangement.Center,
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            Icon(
                imageVector = Icons.Default.Usb,
                contentDescription = null,
                tint = MeyyuraiTeal,
            )
            Spacer(Modifier.height(12.dp))
            Text(
                text = "Waiting for USB / Local Server Connection",
                style = MaterialTheme.typography.titleMedium,
                fontWeight = FontWeight.Bold,
            )
            Spacer(Modifier.height(8.dp))
            Text(
                text = "Target: $webUrl ($errorDetail)\n\n" +
                    "Connect your phone via USB cable with USB Debugging enabled, start Meyyurai on your PC, and run android/usb-run.ps1 to tunnel localhost:8081 over USB.",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
            Spacer(Modifier.height(20.dp))
            Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                OutlinedButton(onClick = onRetry, shape = RoundedCornerShape(12.dp)) {
                    Text("Retry Connection")
                }
                Button(
                    onClick = onOpenEmergencySheet,
                    colors = ButtonDefaults.buttonColors(containerColor = MeyyuraiEmergency),
                    shape = RoundedCornerShape(12.dp),
                ) {
                    Text("Offline Emergency SOS")
                }
            }
        }
    }
}
