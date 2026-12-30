# PowerShell 7. Read installed modules in place. Preserve every previous catalog.
param([Parameter(Mandatory)][string]$Modules,[Parameter(Mandatory)][string]$Out)
$ErrorActionPreference='Stop'
$Out=[IO.Path]::GetFullPath($Out)
if(Test-Path "$Out/records.json"){throw 'Use a new catalog directory'}
$null=[IO.Directory]::CreateDirectory($Out)
$sh="$Modules/Shokuho"
$ta="$Modules/Taikou"
$lw="$Modules/LivingWorldNpcs"
$dll="$lw/tools/tpactool/TpacToolCLI/bin/Release/net9.0/TpacTool.Lib.dll"
$inputs=[Collections.Generic.List[object]]::new()
function Add-InputFile($path){
    $file=Get-Item -LiteralPath $path
    $inputs.Add(@{path=[IO.Path]::GetRelativePath($Modules,$file.FullName);bytes=$file.Length;sha256=(Get-FileHash -LiteralPath $path).Hash})
}
Add-InputFile $dll
[void][Reflection.Assembly]::LoadFrom($dll)
Add-Type -Path "$PSScriptRoot/Plate.cs"
$db=@{}; $data=foreach($mod in $sh,$ta){
 $tab=@{}; $db[(Split-Path $mod -Leaf)]=$tab; $mats=@{}
 foreach($f in Get-ChildItem -LiteralPath "$mod/AssetPackages" -Filter '*.tpac'){
  Add-InputFile $f.FullName
  foreach($it in [TpacTool.Lib.AssetPackage]::new($f.FullName,$true,$false).Items){
   if($it -is [TpacTool.Lib.Metamesh]){$tab[$it.Name]=$it}
   if($it -is [TpacTool.Lib.Material]){$mats[$it.Guid]=$it.Name}
  }
 }
 $items=if($mod -eq $sh){"$mod/ModuleData/items"}else{"$mod/ModuleData/taikou_items"}
 foreach($file in Get-ChildItem -LiteralPath $items -Filter '*.xml'){
  Add-InputFile $file.FullName
  $xml=[xml](Get-Content -Raw -LiteralPath $file.FullName -Encoding UTF8)
  foreach($it in $xml.Items.Item){
   if($it.Type -notin 'HeadArmor','BodyArmor','LegArmor','HandArmor','Cape') {continue}
   $armor=$it.ItemComponent.Armor;$mesh=$tab[[string]$it.mesh]
   $parts=foreach($piece in $mesh.Meshes){if($piece.Lod -eq 0){
     $v=$piece.VertexStream.Data
     if($v.Indices.Length -ne 3*$piece.FaceCount){throw $piece.Name}
     [pscustomobject]@{weights=[Plate]::Weights($v.BoneIndices,$v.BoneWeights);vertices=$v.Positions.Length;mat=$mats[$piece.Material.Guid];guid=[string]$piece.Material.Guid;name=$piece.Name;start=[math]::Round($piece.BoundingBox.Min.Z,3);end=[math]::Round($piece.BoundingBox.Max.Z,3);faces=$piece.FaceCount;skin=$piece.SkinDataSize}
   }}
   $lods=foreach($group in $mesh.Meshes|Group-Object Lod |Sort-Object Name){($group.Group |Measure-Object -Property FaceCount -Sum).Sum}
   [pscustomobject]@{mod=(Split-Path $mod -Leaf);file=$file.Name;id=$it.id;type=$it.Type;mesh=$it.mesh;label=([string]$it.name -replace '^\{[^}]+\}','');civil=$it.Flags.Civilian;body=$armor.covers_body;legs=$armor.covers_legs;hair=$armor.hair_cover_type;gender=$armor.has_gender_variations;material=$armor.material_type;variants=@($mesh.Variations).Count;team=$it.Flags.UseTeamColor;parts=@($parts);levels=@($mesh.Meshes|Group-Object Lod|Sort-Object Name|ForEach-Object {[int]$_.Name});lod=@($lods)}
  }
 }
};
$sets=foreach($file in "$sh/ModuleData/sandboxcore_equipment_sets/shokuho_equipment_sets.xml","$sh/ModuleData/CharacterTroops/ashigaru_units.xml","$ta/ModuleData/spnpccharacters.xml"){
    Add-InputFile $file
    $xml=[xml](Get-Content -LiteralPath $file -Raw)
    foreach($group in $xml.DocumentElement.ChildNodes) {
        if ($group.id -notin 'townsman_default_saikai','default_monk','npc_armed_wanderer_equipment_template_blacksmith_saikai','peasant_farmer','veteran_sword_ashigaru','yari_ashigaru'){continue}
        $source=if($group.LocalName -eq 'NPCCharacter'){$group.Equipments.EquipmentRoster}else{$group.EquipmentSet}
        foreach($kit in $source){
            $ids=foreach($slot in $kit.Equipment){if($slot.slot -in 'Body','Head','Gloves','Leg','Cape'){ $slot.id -replace '^Item\.','' }}
            if($ids){@{key=$group.id;mod=($file.StartsWith($ta) ? 'Taikou' : 'Shokuho');items=@($ids);civil=$kit.civilian;source=$file.Split('/')[-1]}}
        }
    }
}
$skinPath="$sh/ModuleData/skins.xml"
Add-InputFile $skinPath
$xml=[xml](Get-Content -Raw $skinPath)
$skins=foreach($sk in $xml.skins.race.skin){
    if($sk.mesh_maturity_type -ne 'adult'){continue}
    $hair=foreach($h in $sk.hair_meshes.hair_mesh){
        @{name=$h.GetAttribute("name");covers=@($h.cover_type1,$h.cover_type2,$h.cover_type3,$h.cover_type4)}
    }
    @{name=$sk.name;skeleton=$sk.skeleton;hair=@($hair);beard=@($sk.beard_meshes.beard_mesh|Where-Object {$_}|ForEach-Object {$_.GetAttribute('name')})}
}
$script="$lw/tools/armor-pipeline/scripts/build_armor.py"
$names=@{}
foreach($hit in Select-String -Path $script -Pattern '"bone_\d+":\s+"bip01_(\w+)_(\d+)"'){
    $names[$hit.Matches[0].Groups[2].Value]=$hit.Matches[0].Groups[1].Value
}
foreach($path in $script,"$lw/tools/sw2-pipeline/troop_parts_table.py","$lw/tools/sw2-pipeline/build_armors.py","$lw/tools/sw2-pipeline/build_helmets.py","$lw/tools/sw2-pipeline/check_partition.py"){Add-InputFile $path}
$items=@{}
$images=@{}
foreach($row in $data){$items[$row.mod+'/'+$row.id]=$row}
function Add-Projection($key,$mod,$meshes) {
    if($images.ContainsKey($key)){return}
    $views=@([Plate]::new(0),[Plate]::new(1),[Plate]::new(2))
    $streams=foreach($name in $meshes){
        foreach($piece in $db[$mod][$name].Meshes){
            if($piece.Lod -eq 0){
                $v=$piece.VertexStream.Data
                foreach($view in $views){$view.Measure($v.Positions)}
                $v
            }
        }
    }
    $index=0
    if(!$streams){throw "Missing mesh $key"}
    foreach($v in $streams){
        $index++
        foreach($view in $views){$view.Draw($v.Positions,$v.Normals,$v.Indices,$index)}
    }
    $images[$key]=@($views|ForEach-Object {$_.Finish()})
}
foreach($row in $data) {
    if($row.parts.Count){Add-Projection ($row.mod+'/'+$row.mesh) $row.mod @($row.mesh)}
}
foreach($kit in $sets) {
    $meshes=foreach($id in $kit.items){$items[$kit.mod+'/'+$id].mesh}
    $kit.image=$kit.mod+'/'+($meshes -join '+')
    Add-Projection $kit.image $kit.mod $meshes
}
@{items=$data;sets=$sets;skins=$skins;names=$names;inputs=$inputs}|ConvertTo-Json -Depth 12 -Compress|Set-Content "$Out/records.json"
$images|ConvertTo-Json -Depth 4 -Compress|Set-Content "$Out/plates.json"
"$($data.Count) definitions, $($sets.Count) rosters, $($images.Count) plates"
