$ErrorActionPreference='Stop'
$root=$PWD.Path
$tools="$env:LOCALAPPDATA\Android\Sdk\build-tools\36.0.0"
$jar="$env:LOCALAPPDATA\Android\Sdk\platforms\android-36\android.jar"
$dir=Join-Path $root '.expo/standalone'
New-Item -ItemType Directory -Force -Path $dir,"$dir/classes","$dir/dex","$dir/res/drawable" | Out-Null
Copy-Item logo.png "$dir/res/drawable/emblem.png"
Push-Location $dir
try{
'<manifest xmlns:android="http://schemas.android.com/apk/res/android" package="com.wazeer.hr.preview" android:versionCode="1" android:versionName="1.0"><uses-sdk android:minSdkVersion="24" android:targetSdkVersion="34" /><application android:theme="@android:style/Theme.Material.Light.NoActionBar" android:label="Wazeer HR Demo" android:icon="@drawable/emblem" android:allowBackup="false" android:usesCleartextTraffic="false" android:hardwareAccelerated="true"><activity android:name=".Main" android:exported="true" android:windowSoftInputMode="adjustResize" android:configChanges="keyboardHidden|orientation|screenSize"><intent-filter><action android:name="android.intent.action.MAIN"/><category android:name="android.intent.category.LAUNCHER"/></intent-filter></activity></application></manifest>' | Set-Content AndroidManifest.xml -Encoding utf8NoBOM
function Invoke-BuildStep($exe,[string[]]$params){ & $exe @params; if($LASTEXITCODE){throw "Error running $exe"} }
Invoke-BuildStep "$tools/aapt2.exe" @('compile','--dir','res','-o','res.zip')
Invoke-BuildStep "$tools/aapt2.exe" @('link','-I',$jar,'--manifest','AndroidManifest.xml','-o','bare.apk','res.zip')
Invoke-BuildStep "$env:JAVA_HOME/bin/javac.exe" @('-source','8','-target','8','-bootclasspath',$jar,'-d','classes',"$root/Main.java")
Invoke-BuildStep "$env:JAVA_HOME/bin/jar.exe" @('cf','classes.jar','-C','classes','.')
Invoke-BuildStep "$tools/d8.bat" @('--release','--min-api','24','--lib',$jar,'--output','dex','classes.jar')
Add-Type -AssemblyName System.IO.Compression.FileSystem
$zip=[IO.Compression.ZipFile]::Open("$dir/bare.apk",[IO.Compression.ZipArchiveMode]::Update)
try{
[IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip,"$dir/dex/classes.dex","classes.dex")|Out-Null
$web="$root\.expo\demo-web"
Get-ChildItem -Recurse -File -LiteralPath $web | ForEach-Object {
 $name='assets/'+$_.FullName.Substring($web.Length+1).Replace('\','/')
 [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip,$_.FullName,$name)|Out-Null
}
}finally{$zip.Dispose()}
Invoke-BuildStep "$tools/zipalign.exe" @('-f','4','bare.apk','aligned.apk')
$apk="$root/Wazeer-HR-Preview.apk"
Invoke-BuildStep "$tools/apksigner.bat" @('sign','--ks',"$root/android/app/debug.keystore",'--ks-key-alias','androiddebugkey','--ks-pass','pass:android','--key-pass','pass:android','--out',$apk,'aligned.apk')
Invoke-BuildStep "$tools/apksigner.bat" @('verify','--verbose',$apk)
& "$tools/aapt.exe" dump badging $apk | Select-String 'package:|sdkVersion|launchable-activity'
}finally{Pop-Location}
