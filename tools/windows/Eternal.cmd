@echo off
setlocal
set "ETERNAL_SELF=%~f0"
"%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -STA -Command "$s=[IO.File]::ReadAllText($env:ETERNAL_SELF).Replace([string][char]13,''); & ([scriptblock]::Create($s.Substring($s.IndexOf('# ETERNAL_BEGIN' + [char]10)+16)))"
if errorlevel 1 pause
exit /b
# ETERNAL_BEGIN
$ErrorActionPreference='Stop'
$utf8=New-Object Text.UTF8Encoding($false)
$project='otvbadmhwflzbfzmlrmi'
$schemas='public|anomaly|divinity|drizzle|editorial|era|event_loot|hunters|life|pass_private|pulse_private|radar_private|system_v2'
$required=('auth.users auth.identities public.profiles public.manga public.chapters public.chapter_pages public.reading_history public.chapter_reads public.library_entries public.coin_wallets public.coin_transactions public.user_cosmetics public.subscriptions public.rpg_players public.user_roles public.billing_customers drizzle.__drizzle_migrations divinity.paths anomaly.contributions').Split(' ')

function Prepare-Archive($archive,$dir,$restore) {
    $toc = @(& $restore --list $archive 2>$null)
    if($LASTEXITCODE -ne 0){throw 'Arquivo inválido. Se veio em ZIP, extraia o .backup primeiro.'}
    $app=@()
    $users=@()
    $identities=@()
    $data=@{}
    foreach($line in $toc){
        if($line -notmatch '^\d+; \d+ \d+ (.+)$'){continue}
        $item=$Matches[1]
        if($item -match '^TABLE DATA auth users '){$users+=$line;continue}
        if($item -match '^TABLE DATA auth identities '){$identities+=$line;continue}
        # Supabase manages public, PgBouncer and Realtime partitions.
        if($item -match '^SCHEMA - (public|pgbouncer) ' -or $item -match '^TABLE ATTACH realtime '){continue}
        if($item -match "^SCHEMA - ($schemas) "){$app+=$line;continue}
        if($item -match "^TABLE DATA ($schemas) ([a-z_][a-z0-9_]*) "){$data[$Matches[1]+'.'+$Matches[2]]=1}
        if($item -match "^(TABLE DATA|SEQUENCE SET|SEQUENCE OWNED BY|FK CONSTRAINT|ROW SECURITY|MATERIALIZED VIEW DATA|MATERIALIZED VIEW|[A-Z]+) ($schemas) " -or
           $item -match '^POLICY storage (objects|buckets) ' -or $item -match '^TRIGGER auth users '){
            $app+=$line
        } elseif($item -match '^(TABLE|TABLE DATA|SCHEMA) ' -and $item -notmatch '^(TABLE( DATA)? |SCHEMA - )(auth|storage|cron|vault|extensions|graphql|graphql_public|realtime|supabase_migrations|pgsodium|pgsodium_masks|net) '){
            $kind='objeto'
            if($item -cmatch '^(TABLE DATA|TABLE ATTACH|TABLE|SCHEMA -) ([a-z_][a-z0-9_]*) '){
                $kind=$Matches[1]+' / '+$Matches[2]
            }
            throw "Estrutura desconhecida ($kind). A importação parou antes de enviar dados."
        }
    }
    if($users.Count -ne 1 -or $identities.Count -ne 1){throw 'O backup não contém as contas e identidades esperadas.'}
    $data['auth.users']=1
    $data['auth.identities']=1
    foreach($t in $required){if(!$data.ContainsKey($t)){throw "Falta a tabela $t no backup."}}
    # Restore managed account rows before application triggers are installed.
    [IO.File]::WriteAllLines("$dir/list.txt",[string[]]($users+$identities+$app),$utf8)
    & $restore --no-owner --no-publications --no-subscriptions --exit-on-error --use-list "$dir/list.txt" --file "$dir/archive.sql" $archive 2>$null
    if($LASTEXITCODE -ne 0){throw 'Não foi possível descompactar o backup. Confira o download e o suporte Zstandard.'}
    $counts=@{}
    $current=$null
    # Only filter pg_restore ACL statements addressed exclusively to Lovable's sandbox.
    # Keep COPY data and every other role's privileges intact, preserving line numbers.
    $inAcl=$false
    $reader=[IO.File]::OpenText("$dir/archive.sql")
    $writer=[IO.StreamWriter]::new("$dir/body.sql",$false,$utf8)
    $writer.NewLine="`n"
    try{
        while($null -ne ($line=$reader.ReadLine())){
            if(!$current -and $line.StartsWith('-- Name: ')){
                $inAcl=$line.Contains('; Type: ACL;')
            }
            if($inAcl -and !$current -and $line -cmatch '^(GRANT [^;]+ TO|REVOKE [^;]+ FROM) "?sandbox_exec"?( WITH GRANT OPTION)?;$'){
                $line=''
            }
            $writer.WriteLine($line)
            if($current){
                if($line -ceq '\.'){$current=$null}else{$counts[$current]++}
            } elseif($line -cmatch '^COPY ([a-z_][a-z0-9_]*\.[a-z_][a-z0-9_]*) .* FROM stdin;$'){
                $current=$Matches[1]
                if(!$data.ContainsKey($current) -or $counts.ContainsKey($current)){throw 'Seção de dados inesperada.'}
                $counts[$current]=0
            }
        }
    } finally {$reader.Dispose(); $writer.Dispose()}
    Remove-Item -LiteralPath "$dir/archive.sql"
    if($current -or $counts.Count -ne $data.Count){throw 'O arquivo está incompleto ou usa um formato de dados diferente.'}
    foreach($t in 'auth.users','public.profiles','public.reading_history','public.chapter_pages','public.chapter_reads'){
        if(!$counts[$t]){throw "O histórico da Eternal não foi encontrado em $t."}
    }
    return $counts
}

function Write-Checks($counts,$dir,$save){
    $start=@'
BEGIN;
SET LOCAL lock_timeout = '8s';
SET LOCAL statement_timeout = '5min';
DO $guard$
BEGIN
 IF NOT pg_try_advisory_xact_lock(71282554) THEN RAISE EXCEPTION 'ET_BUSY'; END IF;
 LOCK TABLE auth.users,auth.identities IN SHARE ROW EXCLUSIVE MODE;
 IF EXISTS(SELECT FROM auth.users) OR EXISTS(SELECT FROM auth.identities)
 OR EXISTS(SELECT FROM pg_class WHERE relnamespace='public'::regnamespace AND relkind IN ('r','p','m','v','f','S') AND relname <> 'todos')
 THEN RAISE EXCEPTION 'ET_OCCUPIED'; END IF;
END $guard$;
'@
    [IO.File]::WriteAllText("$dir/start.sql",$start,$utf8)
    $end=@'
DO $verify$
BEGIN
 IF EXISTS(SELECT FROM pg_class WHERE relnamespace='public'::regnamespace AND relkind IN ('r','p') AND NOT relrowsecurity)
 THEN RAISE EXCEPTION 'ET_RLS'; END IF;
 IF EXISTS(SELECT FROM public.profiles p LEFT JOIN auth.users u ON u.id=p.id WHERE u.id IS NULL)
 THEN RAISE EXCEPTION 'ET_ACCOUNT'; END IF;
'@
    foreach($t in $counts.Keys){
        $end+="`n IF (SELECT count(*) FROM $t) <> $($counts[$t]) THEN RAISE EXCEPTION 'ET_COUNT'; END IF;"
    }
    $end+='
END $verify$;'
    if($save){$end+="`nCOMMIT;"}else{$end+="`nROLLBACK;"}
    [IO.File]::WriteAllText("$dir/end.sql",$end,$utf8)
}
# Public CA from https://supabase-downloads.s3-ap-southeast-1.amazonaws.com/prod/ssl/prod-ca-2021.crt
# Only libpq in this process reads the temporary bundle. Do not change Windows trust.
function Write-RootBundle($path,$windowsRoots){
    $supabaseRoot=@'
-----BEGIN CERTIFICATE-----
MIIDxDCCAqygAwIBAgIUbLxMod62P2ktCiAkxnKJwtE9VPYwDQYJKoZIhvcNAQEL
BQAwazELMAkGA1UEBhMCVVMxEDAOBgNVBAgMB0RlbHdhcmUxEzARBgNVBAcMCk5l
dyBDYXN0bGUxFTATBgNVBAoMDFN1cGFiYXNlIEluYzEeMBwGA1UEAwwVU3VwYWJh
c2UgUm9vdCAyMDIxIENBMB4XDTIxMDQyODEwNTY1M1oXDTMxMDQyNjEwNTY1M1ow
azELMAkGA1UEBhMCVVMxEDAOBgNVBAgMB0RlbHdhcmUxEzARBgNVBAcMCk5ldyBD
YXN0bGUxFTATBgNVBAoMDFN1cGFiYXNlIEluYzEeMBwGA1UEAwwVU3VwYWJhc2Ug
Um9vdCAyMDIxIENBMIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAqQXW
QyHOB+qR2GJobCq/CBmQ40G0oDmCC3mzVnn8sv4XNeWtE5XcEL0uVih7Jo4Dkx1Q
DmGHBH1zDfgs2qXiLb6xpw/CKQPypZW1JssOTMIfQppNQ87K75Ya0p25Y3ePS2t2
GtvHxNjUV6kjOZjEn2yWEcBdpOVCUYBVFBNMB4YBHkNRDa/+S4uywAoaTWnCJLUi
cvTlHmMw6xSQQn1UfRQHk50DMCEJ7Cy1RxrZJrkXXRP3LqQL2ijJ6F4yMfh+Gyb4
O4XajoVj/+R4GwywKYrrS8PrSNtwxr5StlQO8zIQUSMiq26wM8mgELFlS/32Uclt
NaQ1xBRizkzpZct9DwIDAQABo2AwXjALBgNVHQ8EBAMCAQYwHQYDVR0OBBYEFKjX
uXY32CztkhImng4yJNUtaUYsMB8GA1UdIwQYMBaAFKjXuXY32CztkhImng4yJNUt
aUYsMA8GA1UdEwEB/wQFMAMBAf8wDQYJKoZIhvcNAQELBQADggEBAB8spzNn+4VU
tVxbdMaX+39Z50sc7uATmus16jmmHjhIHz+l/9GlJ5KqAMOx26mPZgfzG7oneL2b
VW+WgYUkTT3XEPFWnTp2RJwQao8/tYPXWEJDc0WVQHrpmnWOFKU/d3MqBgBm5y+6
jB81TU/RG2rVerPDWP+1MMcNNy0491CTL5XQZ7JfDJJ9CCmXSdtTl4uUQnSuv/Qx
Cea13BX2ZgJc7Au30vihLhub52De4P/4gonKsNHYdbWjg7OWKwNv/zitGDVDB9Y2
CMTyZKG3XEu5Ghl1LEnI3QmEKsqaCLv12BnVjbkSeZsMnevJPs1Ye6TjjJwdik5P
o/bKiIz+Fq8=
-----END CERTIFICATE-----
'@
    $roots=@($supabaseRoot)
    foreach($cert in $windowsRoots){
        $roots+="-----BEGIN CERTIFICATE-----`n"+[Convert]::ToBase64String($cert.RawData,'InsertLineBreaks')+"`n-----END CERTIFICATE-----"
    }
    [IO.File]::WriteAllLines($path,[string[]]$roots,$utf8)
}

function Run-Transfer($dir,$psql){
    # Windows PowerShell 5 treats native stderr (including NOTICE) as an error.
    $previous=$ErrorActionPreference
    try {
        $ErrorActionPreference='Continue'
        $log=@(& $psql -X -w -q -v VERBOSITY=verbose -v ON_ERROR_STOP=1 -f "$dir/start.sql" -f "$dir/body.sql" -f "$dir/end.sql" 2>&1)
        $code=$LASTEXITCODE
    } finally {$ErrorActionPreference=$previous}
    if($code -ne 0 -and ($log -join ' ') -match 'certificate verify failed'){throw 'Falha ao validar o certificado do Supabase. Confira a data e hora do computador. A conexão foi bloqueada.'}
    if($code -ne 0){
        $detail=$log -join ' '
        if($detail -match 'ET_OCCUPIED|ET_BUSY'){throw 'Destino ocupado. Nenhum dado existente deve ser substituído.'}
        if($detail -match 'ET_COUNT|ET_RLS|ET_ACCOUNT'){throw "Verificação recusada ($($Matches[0])). Importação cancelada."}
        if($detail -match 'body\.sql:(\d+)'){
            $at=$Matches[1]
            $state=''
            if($detail -cmatch '(?:ERROR|ERRO|FATAL): +([A-Z0-9]{5}):'){$state=" (SQLSTATE $($Matches[1]))"}
            throw "Falha na linha $at$state. Confira o registro do PostgreSQL no Supabase."
        }
        throw 'Não foi possível confirmar o resultado. Confira a senha do banco, a conexão e o destino antes de repetir.'
    }
}

# GUI
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
Add-Type -AssemblyName System.IO.Compression.FileSystem
[Windows.Forms.Application]::EnableVisualStyles()
$title='Eternal Reading  •  Importador'
function Notice($msg){[void][Windows.Forms.MessageBox]::Show($msg,$title)}
function Tools($root,$dir){
    $zip="$root\postgres-17.12.zip"
    $expected='a2cd8a774389347b70be7748ac4a37ef43cb6ee539c5fc3e85ae264b15e4a04c'
    if(!(Test-Path -LiteralPath $zip) -or (Get-FileHash -LiteralPath $zip).Hash -ne $expected){
        Write-Host 'Baixando as ferramentas oficiais do PostgreSQL (386 MB). Aguarde...'
        [Net.ServicePointManager]::SecurityProtocol=[Net.SecurityProtocolType]::Tls12
        $web=New-Object Net.WebClient
        try{$web.DownloadFile('https://get.enterprisedb.com/postgresql/postgresql-17.12-1-windows-x64-binaries.zip',"$dir/pg.zip")}finally{$web.Dispose()}
        if((Get-FileHash -LiteralPath "$dir/pg.zip").Hash -ne $expected){throw 'Download incompleto ou diferente do esperado. Tente novamente.'}
        Move-Item -LiteralPath "$dir/pg.zip" -Destination $zip -Force
    }
    $z=[IO.Compression.ZipFile]::OpenRead($zip)
    try{
        foreach($e in $z.Entries){
            if($e.FullName -match '^pgsql/bin/([a-z0-9_.-]+\.dll|pg_restore\.exe|psql\.exe)$'){
                [IO.Compression.ZipFileExtensions]::ExtractToFile($e,"$dir/$($e.Name)")
            }
        }
    }finally{$z.Dispose()}
    foreach($binary in 'pg_restore','psql'){
        $v=& "$dir/$binary.exe" --version
        if($LASTEXITCODE -ne 0 -or $v -notmatch '17\.12'){throw 'Falha ao abrir o PostgreSQL. Confira o Microsoft Visual C++ Redistributable x64.'}
    }
}
function Control($kind,$label,$y,$height){
    $c=New-Object "Windows.Forms.$kind"
    $c.SetBounds(22,$y,500,$height)
    $c.Text=$label
    $form.Controls.Add($c)
    return $c
}
$dialog=New-Object Windows.Forms.OpenFileDialog
$dialog.Filter='Backup original do Lovable (*.backup)|*.backup'
$dialog.Title='Selecione apenas a exportação original da Eternal no Lovable'
if($dialog.ShowDialog() -ne 'OK'){return}
$root=Join-Path $env:LOCALAPPDATA 'EternalImport'
$dir=Join-Path $root ([guid]::NewGuid().ToString('N'))
try{
    [void][IO.Directory]::CreateDirectory($dir)
    $acl=Get-Acl -LiteralPath $dir
    $acl.SetAccessRuleProtection($true,$false)
    $acl.AddAccessRule((New-Object Security.AccessControl.FileSystemAccessRule([Security.Principal.WindowsIdentity]::GetCurrent().User,'FullControl','ContainerInherit,ObjectInherit','None','Allow')))
    Set-Acl -LiteralPath $dir -AclObject $acl
    Write-Host '[1/4] Preparando as ferramentas em pasta privada...'
    Tools $root $dir
    Write-Host '[2/4] Conferindo tabelas e contando registros...'
    $counts=Prepare-Archive $dialog.FileName $dir "$dir/pg_restore.exe"
    # Known minimums from the January 2 pre-export inventory. Never silently use the December export.
    $baseline=@{'auth.users'=44;'public.profiles'=42;'public.chapters'=7990;'public.chapter_pages'=201567;'public.chapter_reads'=5017;'drizzle.__drizzle_migrations'=125}
    foreach($table in $baseline.Keys){
        if($counts[$table] -lt $baseline[$table]){throw "Há menos registros em $table do que na conferência de 02/01/2027. Confira a data do arquivo."}
    }
    $summary="$($counts.Count) tabelas  •  $($counts['auth.users']) contas  •  $($counts['public.chapters']) capítulos`r`n$($counts['public.chapter_reads']) leituras  •  $($counts['public.reading_history']) posições salvas"
    $form=New-Object Windows.Forms.Form
    $form.Text=$title
    $form.Font=New-Object Drawing.Font('Segoe UI',10)
    $form.StartPosition='CenterScreen'
    $form.ClientSize=New-Object Drawing.Size(548,395)
    $form.FormBorderStyle='FixedDialog'
    $form.MaximizeBox=$false
    $null=Control Label "Supabase Pro   /   São Paulo   /   $project" 18 28
    $null=Control Label $summary 54 56
    $null=Control Label 'Senha do banco de dados do Supabase Pro' 116 24
    $pass=Control TextBox '' 142 32
    $pass.UseSystemPasswordChar=$true
    $null=Control Label 'Simular envia os dados ao projeto novo, verifica e desfaz a transação. A mídia e os serviços externos ficam de fora.' 182 58
    $confirm=Control CheckBox 'Já pausei as gravações no Lovable e selecionei uma nova exportação feita depois da pausa.' 241 54
    $test=Control Button 'Simular primeiro' 303 36
    $test.DialogResult='Retry'
    $import=Control Button 'Importar definitivamente' 346 36
    $import.DialogResult='OK'
    $import.Enabled=$false
    $form.AcceptButton=$test
    $passed=$false
    $confirm.add_CheckedChanged({$import.Enabled=$passed -and $confirm.Checked})
    foreach($var in (Get-ChildItem Env:PG*)){[Environment]::SetEnvironmentVariable($var.Name,$null,'Process')}
    $env:PGHOST='aws-0-sa-east-1.pooler.supabase.com'
    $env:PGPORT='5432'
    $env:PGDATABASE='postgres'
    $env:PGUSER="postgres.$project"
    $env:PGSSLMODE='verify-full'
    $env:PGCONNECT_TIMEOUT='20'
    $env:PGSSLROOTCERT="$dir/roots.pem"
    Write-RootBundle $env:PGSSLROOTCERT (Get-ChildItem Cert:\LocalMachine\Root)
    while($true){
        $choice=$form.ShowDialog()
        if($choice -notin 'OK','Retry'){break}
        if(!$pass.Text){Notice 'Digite a senha do banco apenas nesta janela.';continue}
        $save=$choice -eq 'OK'
        if($save -and (!$passed -or !$confirm.Checked)){break}
        if($save -and [Windows.Forms.MessageBox]::Show("Gravar os dados agora em $project? O site continuará no Lovable.",$title,'YesNo','Warning','Button2') -ne 'Yes'){continue}
        Write-Checks $counts $dir $save
        Write-Host '[3/4] Transferindo e verificando. Não feche esta janela...'
        $env:PGPASSWORD=$pass.Text
        try{Run-Transfer $dir "$dir/psql.exe"}finally{Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue}
        Write-Host '[4/4] Verificação concluída.'
        if($save){Notice "Importação confirmada.`n$summary`nConfira login, mídia e histórico antes de trocar o site.";break}
        Notice "Simulação aprovada. Transação desfeita.`n$summary`nSe a origem segue ativa, feche esta janela e gere o backup final após a pausa."
        $passed=$true
        $import.Enabled=$confirm.Checked
    }
}catch{
    $reason=$_.Exception.Message
    if($reason.Length -gt 230 -or $_.Exception -isnot [Management.Automation.RuntimeException]){$reason='Confira a conexão, o arquivo e as permissões da pasta local.'}
    Notice "Processo interrompido na linha $($_.InvocationInfo.ScriptLineNumber).`n$reason"
}finally{
    if($pass){$pass.Clear()}
    if($form){$form.Dispose()}
    if(Test-Path -LiteralPath $dir){Remove-Item -LiteralPath $dir -Recurse -Force}
}
