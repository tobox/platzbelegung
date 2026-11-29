/** Erzeugt Schlüssel für Web-Push. Ausgabe in die .env übernehmen. */
import webpush from "web-push";
const k = webpush.generateVAPIDKeys();
console.log(`VAPID_PUBLIC_KEY=${k.publicKey}\nVAPID_PRIVATE_KEY=${k.privateKey}\nVAPID_SUBJECT=mailto:deine-adresse@example.org`);
