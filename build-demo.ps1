$ErrorActionPreference="Stop"
$env:ANDROID_HOME="$env:LOCALAPPDATA\Android\Sdk"
$env:NODE_ENV="production"
$accounts=@{}
Get-Content "$env:LOCALAPPDATA/WazeerHR/demo-logins.txt" | ForEach-Object { $id,$pass=$_.Split(' '); $accounts[$id]=$pass }
if($accounts.Count -ne 3){throw "Demo accounts required"}
$env:EXPO_PUBLIC_DEMO_ACCOUNTS=($accounts | ConvertTo-Json -Compress)
try {
Push-Location android
.\gradlew.bat :app:assembleRelease -PwazeerDemo=true '-PreactNativeArchitectures=arm64-v8a,armeabi-v7a' --max-workers=2 --console=plain *> ../android-build.log
if($LASTEXITCODE){Get-Content ../android-build.log -Tail 22;throw "Build failed"}
Copy-Item app/build/outputs/apk/release/app-release.apk ../Wazeer-HR-Demo.apk
}finally{Pop-Location;Remove-Item Env:EXPO_PUBLIC_DEMO_ACCOUNTS}

