<?php
// ===== CONFIG: CHANGE THESE BEFORE GOING LIVE =====
const ADMIN_USER='atulya'; const ADMIN_PASS='admin'; const SECRET_KEY='change-me-to-a-long-random-string';
// ==================================================
function tok_make(){$p=base64_encode(json_encode(['u'=>ADMIN_USER,'e'=>time()+43200]));return $p.'.'.hash_hmac('sha256',$p,SECRET_KEY);}
function token_ok($t){$x=explode('.',(string)$t);if(count($x)!==2||!hash_equals(hash_hmac('sha256',$x[0],SECRET_KEY),$x[1]))return false;$p=json_decode(base64_decode($x[0]),true);return $p&&$p['e']>time();}
if(realpath(__FILE__)===realpath($_SERVER['SCRIPT_FILENAME']??'')){ // login endpoint (not run when included by api.php)
 header('Content-Type: application/json');header('Cache-Control: no-store');
 $b=json_decode(file_get_contents('php://input'),true)?:[];usleep(300000);
 $ok=hash_equals(ADMIN_USER,(string)($b['username']??''))&&hash_equals(ADMIN_PASS,(string)($b['password']??''));
 echo json_encode(['ok'=>true,'admin'=>$ok]+($ok?['token'=>tok_make()]:[]));
}
