param(
  [string]$Package = (Join-Path ([Environment]::GetFolderPath('Desktop')) 'Rezka-Client-0.1.16-Preload.ipk'),
  [string]$Address
)
$ErrorActionPreference='Stop'
if (-not (Test-Path -LiteralPath $Package -PathType Leaf)) { throw "Missing package: $Package" }
if (-not $Address) {
  $Address=(Find-NetRoute -RemoteIPAddress '1.1.1.1' | Where-Object IPAddress | Select-Object -First 1).IPAddress
}
if (-not $Address) { throw 'Specify the computer LAN address using -Address.' }
$cache=Join-Path $env:LOCALAPPDATA ('RezkaCatalog/'+(Get-FileHash -Algorithm SHA256 -LiteralPath $Package).Hash)
$service=Join-Path $cache 'usr/palm/services/io.github.tmichaelan.app.rezkaclient.service'
if (-not (Test-Path -LiteralPath (Join-Path $cache 'ready'))) {
  New-Item -ItemType Directory -Path $cache -Force | Out-Null
  tar -xf $Package -C $cache data.tar.gz
  if ($LASTEXITCODE) { throw 'Could not unpack IPK' }
  tar -xf (Join-Path $cache 'data.tar.gz') -C $cache usr/palm/services/io.github.tmichaelan.app.rezkaclient.service/
  if ($LASTEXITCODE) { throw 'Could not unpack the catalog service' }
  New-Item -ItemType File -Path (Join-Path $cache 'ready') -Force | Out-Null
}
Write-Host "Lampa plugin: http://${Address}:18746/rezka.js"
node (Join-Path $PSScriptRoot 'bridge.cjs') $service $Address
