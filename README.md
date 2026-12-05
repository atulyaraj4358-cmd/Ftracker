# A Vault 🔒
Upload every file to htdocs (InfinityFree) or public_html (cPanel). Set data.json permissions to 664 (or 666 if the host needs it). Test: open /api.php?action=list.
Before going live edit the config block at the top of admin.php: ADMIN_PASS and SECRET_KEY. Enable HTTPS. Back up data.json regularly.
Test: open on phone A and B, login atulya / admin on A, add a file, B shows it within ~5 s.
