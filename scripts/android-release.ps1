# Πακέτο έκδοσης για το Google Play (.aab), υπογεγραμμένο με το κλειδί του android/keystore.properties.
# Χρήση (PowerShell, από τη ρίζα του repo): ./scripts/android-release.ps1
# Βλ. docs/publishing.md για το κλειδί και την πρώτη φορά.
$ErrorActionPreference = 'Stop'
$env:JAVA_HOME = 'C:\Program Files\Android\Android Studio\jbr'
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"

if (-not (Test-Path 'android/keystore.properties')) {
  Write-Warning 'Δεν υπάρχει android/keystore.properties: το πακέτο θα βγει ΧΩΡΙΣ υπογραφή (δεν ανεβαίνει στο Google Play).'
}

npm run build:app
if ($LASTEXITCODE -ne 0) { throw 'Το build της εφαρμογής απέτυχε.' }

Push-Location android
try {
  .\gradlew.bat bundleRelease
  if ($LASTEXITCODE -ne 0) { throw 'Το bundleRelease απέτυχε.' }
} finally {
  Pop-Location
}

$aab = 'android/app/build/outputs/bundle/release/app-release.aab'
Write-Host "Έτοιμο: $aab ($([math]::Round((Get-Item $aab).Length / 1MB, 1)) MB)"
