@echo off
setlocal
set "ETERNAL_SELF=%~f0"
"%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -STA -Command "$s=[IO.File]::ReadAllText($env:ETERNAL_SELF).Replace([string][char]13,''); & ([scriptblock]::Create($s.Substring($s.IndexOf('# ETERNAL_BEGIN' + [char]10)+16)))"
if errorlevel 1 pause
exit /b
# ETERNAL_BEGIN
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Net.Http
$origin='https://c--71ea1b67-94a5-4ed1-98d3-fcf85f2249e7-prod.lovable.cloud'
$publishable='sb_publishable_FZ2-oLPHlQsuJc_ekqkvkQ_uCQysDBp'
$destination='https://otvbadmhwflzbfzmlrmi.supabase.co'
$images=@('image/jpeg','image/png','image/webp')
$motion=$images+@('image/gif','image/apng','video/mp4','video/webm')
# Snapshot from the database export window. No database_export_* buckets.
$plan=[ordered]@{
  'avatars'=@{count=23;bytes=10341837;limit=2MB;types=$images+@('image/gif')}
  'cosmetic-media'=@{count=7;bytes=495861;limit=15MB;types=$motion}
  'feed-media'=@{count=1;bytes=21374;limit=5MB;types=$images}
  'manga-media'=@{count=289;bytes=156182190;limit=50MB;types=$images+@('image/avif','image/gif')}
  'profile-banners'=@{count=3;bytes=8857635;limit=10MB;types=$motion}
}
function Send-Request($side,$method,$path,$payload=$null,$mime=''){
    $source=$side -eq 'origem'
    $base=if($source){$origin}else{$destination}
    $key=if($source){$publishable}else{$secret}
    $req=[Net.Http.HttpRequestMessage]::new([Net.Http.HttpMethod]::new($method),"$base/$path")
    try{
        $req.Headers.Add('apikey',$key)
        if($source -and $token){$req.Headers.Authorization=[Net.Http.Headers.AuthenticationHeaderValue]::new('Bearer',$token)}
        if($mime){
            $req.Headers.Add('x-upsert','false')
            $req.Content=[Net.Http.ByteArrayContent]::new($payload)
            $req.Content.Headers.ContentType=[Net.Http.Headers.MediaTypeHeaderValue]::new($mime)
        }elseif($null -ne $payload){
            $req.Content=[Net.Http.StringContent]::new((ConvertTo-Json -InputObject $payload -Compress -Depth 5),[Text.Encoding]::UTF8,'application/json')
        }
        try{$res=$http.SendAsync($req).GetAwaiter().GetResult()}
        catch{throw "Eternal | Falha de conexão com $side. Verifique a internet e tente novamente."}
        try{
            if(!$res.IsSuccessStatusCode){
                $status=[int]$res.StatusCode
                $hint=if($path.StartsWith('auth/')){'Confira se o Lovable está ativo e se o login da Eternal aceita e-mail e senha.'}
                  elseif($side -eq 'destino' -and $status -in 401,403){'Confira a chave secreta do Supabase Pro.'}
                  else{'Confira as permissões e tente novamente.'}
                throw "Eternal | HTTP $status em $side durante $stage. $hint"
            }
            if($method -eq 'GET' -and $path.StartsWith('storage/v1/object/authenticated/')){
                return ,($res.Content.ReadAsByteArrayAsync().GetAwaiter().GetResult())
            }
            if(!$mime){
                # Windows PowerShell 5.1 can emit a JSON array as a single pipeline object.
                $json=$res.Content.ReadAsStringAsync().GetAwaiter().GetResult() | ConvertFrom-Json
                foreach($record in $json){$record}
            }
        }finally{$res.Dispose()}
    }finally{$req.Dispose()}
}
function Storage-Path([string]$name){
    $parts=$name.Split('/')
    foreach($part in $parts){
        if(!$part -or $part -in '.','..' -or $part.Contains('\') -or $part -match '[\x00-\x1f]'){throw 'Eternal | Caminho de arquivo inválido.'}
    }
    return (($parts | ForEach-Object {[Uri]::EscapeDataString($_)}) -join '/')
}
function List-Media($side,$bucket,$prefix=''){
    if($prefix.Split('/').Length -gt 32){throw 'Eternal | Estrutura de pastas inválida.'}
    $offset=0
    do {
        $rows=@(Send-Request $side POST "storage/v1/object/list/$bucket" @{
            prefix=$prefix;limit=100;offset=$offset;sortBy=@{column='name';order='asc'}
        } | Where-Object { $null -ne $_ })
        foreach($row in $rows){
            $name=$prefix+$row.name
            $encoded=Storage-Path $name
            if(!$row.id){List-Media $side $bucket "$name/";continue}
            [pscustomobject]@{bucket=$bucket;path=$encoded;size=[long]$row.metadata.size;mime=[string]$row.metadata.mimetype;file=$null}
        }
        $offset+=$rows.Count
    }while($rows.Count -eq 100)
}
function Local-Media($folder,$bucket){
    $root=Join-Path $folder $bucket
    if(!(Test-Path -LiteralPath $root -PathType Container)){throw "Eternal | Falta a pasta $bucket."}
    $types=@{jpg='image/jpeg';jpeg='image/jpeg';webp='image/webp';png='image/png';gif='image/gif';avif='image/avif';apng='image/apng';mp4='video/mp4';webm='video/webm'}
    $dirs=[Collections.Generic.Stack[string]]::new()
    $dirs.Push($root)
    while($dirs.Count){
        $dir=$dirs.Pop()
        if((Get-Item -LiteralPath $dir).Attributes -band [IO.FileAttributes]::ReparsePoint){throw 'Eternal | Use pastas locais sem atalhos.'}
        foreach($item in Get-ChildItem -LiteralPath $dir -Force){
            if($item.Attributes -band [IO.FileAttributes]::ReparsePoint){throw 'Eternal | Use arquivos locais sem atalhos.'}
            if($item.PSIsContainer){$dirs.Push($item.FullName);continue}
            if($item.Name -in 'desktop.ini','Thumbs.db','.DS_Store'){continue}
            $encoded=Storage-Path ($item.FullName.Substring($root.Length+1).Replace('\','/'))
            [pscustomobject]@{bucket=$bucket;path=$encoded;size=$item.Length;mime=$types[$item.Extension.TrimStart('.')];file=$item.FullName}
        }
    }
}
function Inventory($folder){
    $seen=[Collections.Generic.HashSet[string]]::new([StringComparer]::Ordinal)
    foreach($bucket in $plan.Keys){
        $cfg=$plan[$bucket]
        Write-Host "Conferindo $bucket..."
        $items=@(if($folder){Local-Media $folder $bucket}else{List-Media origem $bucket})
        $bytes=0
        foreach($i in $items){
            if(!$seen.Add("$bucket/$($i.path)") -or $i.size -le 0 -or $i.size -gt $cfg.limit -or $i.mime -notin $cfg.types){
                throw "Eternal | Revise formato, tamanho ou duplicação em $bucket. Nada foi enviado."
            }
            $bytes+=$i.size
        }
        if($items.Count -ne $cfg.count -or $bytes -ne $cfg.bytes){
            throw "Eternal | $bucket tem $($items.Count) de $($cfg.count) arquivos e $bytes de $($cfg.bytes) bytes. Confira acesso de administrador e pastas. Cópia bloqueada."
        }
        $items
    }
}
function Read-Bytes($i,$side){
    if($side -eq 'origem' -and $i.file){return ,([IO.File]::ReadAllBytes($i.file))}
    Send-Request $side GET "storage/v1/object/authenticated/$($i.bucket)/$($i.path)"
}
function Copy-Media($items,$buckets){
    $existing=[Collections.Generic.HashSet[string]]::new([StringComparer]::Ordinal)
    foreach($bucket in $plan.Keys){
        $cfg=$plan[$bucket]
        if($bucket -cin $buckets){
            foreach($old in (List-Media destino $bucket)){[void]$existing.Add("$bucket/$($old.path)")}
        }else{
            Send-Request destino POST 'storage/v1/bucket' @{id=$bucket;name=$bucket;public=$false;file_size_limit=$cfg.limit;allowed_mime_types=$cfg.types} | Out-Null
        }
    }
    $n=0
    $sent=0
    $sha=[Security.Cryptography.SHA256]::Create()
    try{
        foreach($i in $items){
            $stage=$i.bucket
            $key="$stage/$($i.path)"
            $sourceBytes=Read-Bytes $i origem
            if($sourceBytes.Length -ne $i.size){throw "Eternal | O arquivo mudou em $stage. Repita a conferência."}
            $sum=[Convert]::ToBase64String($sha.ComputeHash($sourceBytes))
            if(!$existing.Contains($key)){
                Send-Request destino POST "storage/v1/object/$key" $sourceBytes $i.mime | Out-Null
                $sent++
            }
            $copy=Read-Bytes $i destino
            if($copy.Length -ne $i.size -or [Convert]::ToBase64String($sha.ComputeHash($copy)) -cne $sum){
                throw "Eternal | Conteúdo diferente em $stage no item $($n+1). Nenhum arquivo foi sobrescrito. Verificados até aqui $n."
            }
            $n++
            Write-Host "[$n/$($items.Count)] $stage verificado"
        }
    }finally{$sha.Dispose()}
    return "Verificados $n arquivos. Enviados $sent. Já existentes e idênticos $($n-$sent)."
}

# GUI
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
[Windows.Forms.Application]::EnableVisualStyles()
[Net.ServicePointManager]::SecurityProtocol=[Net.SecurityProtocolType]::Tls12
$title='Eternal Reading  •  Mídias privadas'
function Notice($msg){[void][Windows.Forms.MessageBox]::Show($msg,$title)}
function Control($kind,$label,$y,$height){
    $c=New-Object "Windows.Forms.$kind"
    $c.SetBounds(22,$y,506,$height)
    $c.Text=$label
    $form.Controls.Add($c)
    return $c
}
$handler=[Net.Http.HttpClientHandler]::new()
$handler.AllowAutoRedirect=$false
$handler.UseCookies=$false
$http=[Net.Http.HttpClient]::new($handler)
$http.Timeout=[timespan]::FromSeconds(120)
$http.MaxResponseContentBufferSize=52MB
$stage='acesso'
$form=New-Object Windows.Forms.Form
$form.Text=$title
$form.Font=New-Object Drawing.Font('Segoe UI',10)
$form.StartPosition='CenterScreen'
$form.ClientSize=New-Object Drawing.Size(550,468)
$form.FormBorderStyle='FixedDialog'
$form.MaximizeBox=$false
$null=Control Label 'Origem  /  Eternal no Lovable  •  323 arquivos privados' 18 28
$null=Control Label 'E-mail de administrador da Eternal' 54 25
$email=Control TextBox '' 80 30
$null=Control Label 'Senha da conta na Eternal' 116 25
$password=Control TextBox '' 142 30
$password.UseSystemPasswordChar=$true
$local=Control CheckBox 'Usar cinco pastas já baixadas em vez de entrar na Eternal' 180 46
$local.add_CheckedChanged({$email.Enabled=!$local.Checked;$password.Enabled=!$local.Checked})
$null=Control Label 'Destino  /  Supabase Pro  •  otvbadmhwflzbfzmlrmi' 238 28
$null=Control Label 'Chave secreta temporária do projeto (sb_secret_...)' 276 25
$keyBox=Control TextBox '' 302 30
$keyBox.UseSystemPasswordChar=$true
$null=Control Label 'As credenciais ficam na memória desta janela. O R2 permanece intacto. A gravação só começa depois da confirmação.' 341 62
$go=Control Button 'Conferir arquivos' 410 40
$go.DialogResult='OK'
$form.AcceptButton=$go
try{
    if($form.ShowDialog() -ne 'OK'){return}
    $secret=$keyBox.Text.Trim()
    $keyBox.Clear()
    if($secret -cnotmatch '^sb_secret_[A-Za-z0-9_-]+$'){throw 'Eternal | Use uma chave secreta do projeto novo. A senha do banco não serve para o Storage.'}
    $stage='conferência dos buckets'
    $buckets=@(Send-Request destino GET 'storage/v1/bucket')
    foreach($b in $buckets){
        if($b.id -in $plan.Keys -and $b.public -ne $false){throw "Eternal | Destino $($b.id) não é privado. Operação bloqueada."}
    }
    $folder=$null
    if($local.Checked){
        $picker=New-Object Windows.Forms.FolderBrowserDialog
        $picker.Description='Selecione a pasta que contém avatars, cosmetic-media, feed-media, manga-media e profile-banners'
        if($picker.ShowDialog() -ne 'OK'){return}
        $folder=$picker.SelectedPath
    }else{
        if(!$email.Text.Trim() -or !$password.Text){throw 'Eternal | Informe o login de administrador da Eternal.'}
        $stage='login'
        $token=(Send-Request origem POST 'auth/v1/token?grant_type=password' @{email=$email.Text.Trim();password=$password.Text}).access_token
        $password.Clear()
        if(!$token){throw 'Eternal | Login não confirmado. Confira o acesso da conta.'}
    }
    $stage='inventário'
    $items=@(Inventory $folder)
    $total=($items | Measure-Object -Property size -Sum).Sum
    if($items.Count -ne 323 -or $total -ne 175898897){throw 'Eternal | Inventário incompleto. Envio bloqueado.'}
    $prompt="Conferidos $($items.Count) arquivos e 175.898.897 bytes.`r`n`r`nCriar as pastas privadas ausentes e copiar para otvbadmhwflzbfzmlrmi? Arquivos existentes serão comparados sem substituição."
    if([Windows.Forms.MessageBox]::Show($prompt,$title,'YesNo','Question','Button2') -ne 'Yes'){return}
    $stage='preparação do destino'
    $report=Copy-Media $items @($buckets | ForEach-Object {$_.id})
    Notice "$report`r`nConfira as imagens no app antes de remover a origem."
}catch{
    $reason=$_.Exception.Message
    if(!$reason.StartsWith('Eternal |')){$reason="Falha em $stage na linha $($_.InvocationInfo.ScriptLineNumber). Nenhuma credencial é necessária para informar o erro."}
    Notice "$reason`r`nAo executar novamente, os arquivos iguais serão aproveitados."
}finally{
    $password.Clear()
    $keyBox.Clear()
    $secret=$null
    $token=$null
    $form.Dispose()
    $http.Dispose()
}
