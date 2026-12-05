<?php
require __DIR__.'/admin.php';
header('Content-Type: application/json; charset=utf-8');header('Cache-Control: no-store');
$F=__DIR__.'/data.json';$a=$_GET['action']??'';
function out($d,$c=200){http_response_code($c);echo json_encode($d,JSON_UNESCAPED_UNICODE);exit;}
function clean($s,$n){return mb_substr(trim(strip_tags((string)$s)),0,$n);}
function rd($F){if(!is_file($F))file_put_contents($F,'{"version":1,"updated":0,"files":[],"apps":[],"scores":{},"deleted":[]}');
 $h=fopen($F,'r');flock($h,LOCK_SH);$s=stream_get_contents($h);flock($h,LOCK_UN);fclose($h);$d=json_decode($s,true);
 return is_array($d)?$d+['deleted'=>[]]:['version'=>1,'updated'=>0,'files'=>[],'apps'=>[],'scores'=>[],'deleted'=>[]];}
function mut($F,$fn){$l=fopen($F.'.lock','c');flock($l,LOCK_EX);$d=rd($F);$r=$fn($d);
 if($r!==false){$d['version']++;$d['updated']=time();$t=$F.'.tmp';file_put_contents($t,json_encode($d,JSON_UNESCAPED_UNICODE));rename($t,$F);}
 flock($l,LOCK_UN);return $r;}
function item($b,$kind){$t=strtoupper(clean($b['type']??'',6));
 if($kind==='files'&&!in_array($t,['APK','PDF','ZIP']))return 'Type must be APK, PDF or ZIP';
 if($kind==='apps')$t='APP';
 $l=clean($b['link']??'',500);if(!preg_match('#^https?://#i',$l)||!filter_var($l,FILTER_VALIDATE_URL))return 'Link must be a valid http(s) URL';
 $ti=clean($b['title']??'',80);if($ti==='')return 'Title is required';
 $ic=['APK'=>'🤖','PDF'=>'📄','ZIP'=>'🗜️','APP'=>'📱'];
 $tg=is_array($b['tags']??null)?$b['tags']:explode(',',(string)($b['tags']??''));
 return ['title'=>$ti,'desc'=>clean($b['desc']??'',400),'type'=>$t,'size'=>clean($b['size']??'',20),'link'=>$l,
  'icon'=>clean($b['icon']??'',8)?:$ic[$t],'tags'=>array_slice(array_values(array_filter(array_map(fn($x)=>clean($x,20),$tg))),0,8)];}
if($a==='version'){out(['version'=>rd($F)['version']]);}
if($a==='list'){$d=rd($F);unset($d['deleted']);out($d);}
if($a==='since'){$d=rd($F);$v=(int)($_GET['v']??0);$f=fn($x)=>array_values(array_filter($x,fn($i)=>($i['v']??0)>$v));
 out(['version'=>$d['version'],'files'=>$f($d['files']),'apps'=>$f($d['apps']),'deleted'=>array_values(array_map(fn($x)=>$x['id'],array_filter($d['deleted'],fn($x)=>$x['v']>$v)))]);}
if($_SERVER['REQUEST_METHOD']!=='POST')out(['error'=>'Bad request'],400);
$k=sys_get_temp_dir().'/vrl_'.md5($_SERVER['REMOTE_ADDR'].date('Hi'));$n=(int)@file_get_contents($k)+1;@file_put_contents($k,$n);
if($n>40)out(['error'=>'Too many requests, slow down'],429);
$b=json_decode(file_get_contents('php://input'),true)?:[];
if($a==='increment_download'){$id=clean($b['id']??'',20);mut($F,function(&$d)use($id){foreach(['files','apps'] as $k)foreach($d[$k] as &$i)if($i['id']===$id){$i['downloads']++;$i['v']=$d['version']+1;return true;}return false;});out(['ok'=>true]);}
if($a==='submit_score'){$g=clean($b['game']??'',20);$nm=clean($b['name']??'Guest',16);$sc=(int)($b['score']??0);
 mut($F,function(&$d)use($g,$nm,$sc){$d['scores'][$g][]=['name'=>$nm,'score'=>$sc];usort($d['scores'][$g],fn($x,$y)=>$y['score']<=>$x['score']);$d['scores'][$g]=array_slice($d['scores'][$g],0,10);});out(['ok'=>true]);}
if(!token_ok($_SERVER['HTTP_X_TOKEN']??''))out(['error'=>'Admin only'],403);
$kind=($b['kind']??'')==='apps'?'apps':'files';
if($a==='add'){$it=item($b,$kind);if(is_string($it))out(['error'=>$it],422);
 $r=mut($F,function(&$d)use($it,$kind){$it+=['id'=>bin2hex(random_bytes(5)),'date'=>date('Y-m-d'),'downloads'=>0,'addedBy'=>ADMIN_USER,'v'=>$d['version']+1];$d[$kind][]=$it;return $it;});out(['ok'=>true,'item'=>$r]);}
if($a==='edit'){$id=clean($b['id']??'',20);$res=mut($F,function(&$d)use($b,$id){foreach(['files','apps'] as $k)foreach($d[$k] as &$i)if($i['id']===$id){$n=item($b,$k);if(is_string($n))return $n;$i=array_merge($i,$n,['v'=>$d['version']+1]);return true;}return false;});
 if(is_string($res))out(['error'=>$res],422);out(['ok'=>true]);}
if($a==='delete'){$id=clean($b['id']??'',20);
 mut($F,function(&$d)use($id){$f=false;foreach(['files','apps'] as $k){$n=count($d[$k]);$d[$k]=array_values(array_filter($d[$k],fn($i)=>$i['id']!==$id));if(count($d[$k])<$n)$f=true;}
  if(!$f)return false;$d['deleted'][]=['id'=>$id,'v'=>$d['version']+1];$d['deleted']=array_slice($d['deleted'],-200);return true;});out(['ok'=>true]);}
out(['error'=>'Unknown action'],400);
