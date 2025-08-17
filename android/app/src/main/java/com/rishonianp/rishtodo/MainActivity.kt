package com.rishonianp.rishtodo

import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.util.Log
import com.facebook.react.ReactActivity
import com.facebook.react.ReactActivityDelegate
import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint.fabricEnabled
import com.facebook.react.defaults.DefaultReactActivityDelegate
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.WritableMap
import com.facebook.react.modules.core.DeviceEventManagerModule
import expo.modules.ReactActivityDelegateWrapper
import org.json.JSONObject

class MainActivity : ReactActivity() {
    private var pendingIntent: Intent? = null

       override fun getMainComponentName(): String {
        return "rishtodo"  // Change from "main" to "rishtodo"
    }

    override fun createReactActivityDelegate(): ReactActivityDelegate =
        ReactActivityDelegateWrapper(this, BuildConfig.DEBUG, DefaultReactActivityDelegate(this, mainComponentName, fabricEnabled))

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        Log.d("MainActivity", "🚀 onCreate called")
        
        // Handle the initial intent
        handleIntent(intent)
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        Log.d("MainActivity", "🔄 onNewIntent called with: $intent")
        
        // Update the activity's intent
        setIntent(intent)
        
        // Handle the new intent
        handleIntent(intent)
    }

private fun handleIntent(intent: Intent?) {
    intent?.let {
        Log.d("MainActivity", "🔍 handleIntent called with intent: $it")
        Log.d("MainActivity", "📊 Intent details - Action: ${it.action}, Data: ${it.data}")
        
        when (it.action) {
            Intent.ACTION_VIEW -> {
                // Handle deep links
                it.data?.let { uri ->
                    Log.d("MainActivity", "🔗 URL breakdown - Scheme: ${uri.scheme}, Host: ${uri.host}, Task: ${uri.getQueryParameter("task")}")

                    // Match iOS deep link: rishtodo://addtask?task=...
                    if (uri.scheme == "rishtodo" && uri.host == "addtask") {
                        val task = uri.getQueryParameter("task")
                        if (!task.isNullOrEmpty()) {
                            Log.d("MainActivity", "✅ Valid deep link with task: $task")
                            sendEventToReactNative(task)
                        } else {
                            Log.w("MainActivity", "❌ Intent doesn't match expected format or missing task")
                            Log.d("MainActivity", "Expected: rishtodo://addtask?task=<value>")
                            Log.d("MainActivity", "Received: $uri")
                        }
                    }
                }
            }
            "com.google.android.gms.actions.FULFILL_ACTION" -> {
                // Handle Google Assistant actions
                Log.d("MainActivity", "🎙️ Google Assistant action received")
                val extras = it.extras
                if (extras != null) {
                    // Log all extras for debugging
                    Log.d("MainActivity", "📦 All extras keys: ${extras.keySet()}")
                    for (key in extras.keySet()) {
                        Log.d("MainActivity", "🔑 Extra key: $key, value: ${extras.get(key)}")
                    }
                    
                    val parametersJson = extras.getString("com.google.android.gms.actions.EXTRA_PARAMETERS_JSON")
                    Log.d("MainActivity", "📋 Parameters JSON: $parametersJson")
                    
                    if (parametersJson != null) {
                        try {
                            // First try parsing as valid JSON
                            val json = JSONObject(parametersJson)
                            Log.d("MainActivity", "🔍 Parsed JSON: $json")
                            val thing = json.optJSONObject("thing")
                            Log.d("MainActivity", "🎯 Thing object: $thing")
                            val itemName = thing?.optString("name")
                            Log.d("MainActivity", "📝 Item name: $itemName")
                            
                            if (itemName != null && itemName.isNotEmpty()) {
                                Log.d("MainActivity", "✅ Google Assistant item: $itemName")
                                sendEventToReactNative(itemName)
                            } else {
                                Log.w("MainActivity", "❌ No item name found in Google Assistant parameters")
                            }
                        } catch (e: Exception) {
                            Log.w("MainActivity", "🔧 JSON parsing failed, trying to fix malformed JSON: ${e.message}")
                            
                            // Try to fix malformed JSON by adding quotes
                            try {
                                val fixedJson = parametersJson
                                    .replace("{thing:{name:", "{\"thing\":{\"name\":\"")
                                    .replace("}}", "\"}}")
                                
                                Log.d("MainActivity", "🔧 Fixed JSON: $fixedJson")
                                
                                val json = JSONObject(fixedJson)
                                val thing = json.optJSONObject("thing")
                                val itemName = thing?.optString("name")
                                
                                if (itemName != null && itemName.isNotEmpty()) {
                                    Log.d("MainActivity", "✅ Google Assistant item (fixed): $itemName")
                                    sendEventToReactNative(itemName)
                                } else {
                                    Log.w("MainActivity", "❌ No item name found in fixed JSON")
                                }
                            } catch (e2: Exception) {
                                Log.e("MainActivity", "❌ Error parsing even fixed JSON: ${e2.message}")
                                
                                // Last resort: try regex extraction
                                val pattern = "name:([^}]+)".toRegex()
                                val match = pattern.find(parametersJson)
                                val itemName = match?.groupValues?.get(1)?.trim()
                                
                                if (itemName != null && itemName.isNotEmpty()) {
                                    Log.d("MainActivity", "✅ Google Assistant item (regex): $itemName")
                                    sendEventToReactNative(itemName)
                                } else {
                                    Log.e("MainActivity", "❌ Could not extract item name from: $parametersJson")
                                }
                            }
                        }
                    } else {
                        Log.w("MainActivity", "❌ No EXTRA_PARAMETERS_JSON found")
                    }
                } else {
                    Log.w("MainActivity", "❌ No extras found in Google Assistant intent")
                }
            }
            else -> {
                Log.d("MainActivity", "ℹ️ Intent not a VIEW action or no data - Action: ${it.action}, Data: ${it.data}")
            }
        }
    }
}

    private fun sendEventToReactNative(itemName: String?) {
        if (itemName.isNullOrEmpty()) {
            Log.w("MainActivity", "❌ Cannot send event: itemName is null or empty")
            return
        }
        
        try {
            Log.d("MainActivity", "📤 Attempting to send event to React Native: $itemName")
            
            val reactContext = reactInstanceManager?.currentReactContext
            
            if (reactContext != null) {
                // React context is ready, send the event
                val params: WritableMap = Arguments.createMap().apply {
                    putString("action", "addData")
                    putString("itemName", itemName)
                }
                
                reactContext
                    .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
                    ?.emit("GoogleAssistantAction", params)
                    
                Log.d("MainActivity", "✅ Event sent successfully to React Native")
                
                // Clear pending intent after successful send
                pendingIntent = null
            } else {
                Log.w("MainActivity", "⏳ React context not ready, retrying in 1 second")
                // React context not ready, retry after a delay
                Handler(Looper.getMainLooper()).postDelayed({
                    sendEventToReactNative(itemName)
                }, 1000) // Retry after 1 second
            }
        } catch (e: Exception) {
            // Log the error and retry
            Log.e("MainActivity", "💥 Error sending event to React Native: ${e.message}", e)
            
            // Retry after a delay if we still have a pending intent
            if (pendingIntent != null) {
                Handler(Looper.getMainLooper()).postDelayed({
                    sendEventToReactNative(itemName)
                }, 2000) // Retry after 2 seconds
            }
        }
    }

    override fun onResume() {
        super.onResume()
        Log.d("MainActivity", "📱 onResume called")
        
        // Check if we have a pending intent to retry
        pendingIntent?.let { intent ->
            val data = intent.data
            val itemName = data?.getQueryParameter("itemName")
            if (!itemName.isNullOrEmpty()) {
                Log.d("MainActivity", "🔄 Retrying pending intent with itemName: $itemName")
                sendEventToReactNative(itemName)
            }
        }
    }
}