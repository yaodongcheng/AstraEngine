# Local, author-supplied Shokuho civilian set only. Never fall back to base-game resources.
param([Parameter(Mandatory)][string]$Modules)
$ErrorActionPreference='Stop'
$m=$Modules
$sh=Join-Path $m 'Shokuho'
$lib="$m/LivingWorldNpcs/tools/tpactool/TpacToolCLI/bin/Release/net9.0/TpacTool.Lib.dll"
$out=Join-Path $PSScriptRoot '../../ResourceLibrary/characters/studies/kyoto-cast-local/sho_peasant_outfit_a'
if(Test-Path -LiteralPath $out){throw 'Use the existing local source'}
[void][Reflection.Assembly]::LoadFrom($lib)
$table=@{}; $mats=@{}; $tex=@{}
foreach($file in Get-ChildItem -LiteralPath "$sh/AssetPackages" -Filter '*.tpac'){
 foreach($i in [TpacTool.Lib.AssetPackage]::new($file.FullName,$true,$false).Items){
  if($i -is [TpacTool.Lib.Metamesh]){$table[$i.Name]=$i}
  if($i -is [TpacTool.Lib.Material]){$mats[$i.Guid]=$i}
  if($i -is [TpacTool.Lib.Texture]){$tex[$i.Guid]=$i}
 }
}
$pieces=@($table['sho_peasant_outfit_a'].Meshes | Where-Object Lod -eq 0)
if($pieces.Count -ne 3){throw 'Expected kimono, hakama and belt'}
[void][IO.Directory]::CreateDirectory($out)
$data=foreach($piece in $pieces){
 $mat=$mats[$piece.Material.Guid]
 $layers=foreach($slot in 0,2,4){
  $texture=$tex[$mat.Textures[$slot].Guid]
  if($texture.Name -notmatch '^sho_[a-z_0-9]+$' -or !$texture.HasPixelData){throw $mat.Name}
  $fileName=$texture.Name+'.bin'
  $stream=[IO.File]::OpenWrite("$out/$fileName")
  try{
   $levels=$texture.TexturePixels.Data.RawImage[0]
   foreach($level in $levels){$stream.Write($level,0,$level.Length)}
  }finally{$stream.Dispose()}
  @{file=$fileName;format=$texture.Format.ToString();levels=$levels.Length;width=$texture.Width;height=$texture.Height;guid=$texture.Guid}
 }
 $v=$piece.VertexStream.Data
 $rows=for($i=0;$i -lt $v.Positions.Length;$i++){
  $p=$v.Positions[$i];$n=$v.Normals[$i];$uv=$v.Uv1[$i];$b=$v.BoneIndices[$i];$w=$v.BoneWeights[$i]
  ,@($p.X,$p.Y,$p.Z,$n.X,$n.Y,$n.Z,$uv.X,$uv.Y,$b.B1,$b.B2,$b.B3,$b.B4,$w.W1,$w.W2,$w.W3,$w.W4)
 }
 @{mesh=$piece.Name;mat=$mat.Name;maps=$layers;vertices=$rows;indices=$v.Indices}
}
$data | ConvertTo-Json -Depth 7 -Compress | Set-Content "$out/parts.json" -Encoding utf8
