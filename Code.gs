/* Google Apps Script : reçoit les commandes du site et les écrit dans Google Sheets.
   À coller dans Extensions > Apps Script (voir le guide). */

const SHEET_NAME   = "Commandes";   // nom de l'onglet qui recevra les commandes
const NOTIFY_EMAIL = "";            // facultatif : votre e-mail pour être prévenue (ex : "moi@gmail.com")

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);                       // évite que deux commandes s'écrasent
  try {
    const d = JSON.parse(e.postData.contents);

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let sh = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);

    // Première commande : on crée la ligne de titres et la liste de statuts
    if (sh.getLastRow() === 0) {
      sh.appendRow(["Date", "Statut", "Nom", "Téléphone", "Wilaya", "Commune", "Adresse",
                    "Livraison", "Quantité", "Tarif", "Prix unitaire (DA)", "Frais livraison (DA)", "Total (DA)", "Remarque"]);
      sh.getRange("1:1").setFontWeight("bold").setBackground("#F2B84B");
      sh.setFrozenRows(1);
      sh.getRange("D:D").setNumberFormat("@");   // le téléphone garde son 0 au début
      sh.getRange("B2:B2000").setDataValidation(
        SpreadsheetApp.newDataValidation()
          .requireValueInList(["Nouvelle", "Confirmée", "Pas de réponse", "Annulée", "Livrée"], true)
          .build());
    }

    sh.appendRow([
      new Date(), "Nouvelle", d.nom, String(d.telephone), d.wilaya, d.commune, d.adresse,
      d.livraison, d.quantite, d.tarif, d.prix_unitaire, d.frais_livraison, d.total, d.remarque
    ]);

    if (NOTIFY_EMAIL) {
      MailApp.sendEmail(NOTIFY_EMAIL, "Nouvelle commande – " + d.nom,
        d.nom + " (" + d.telephone + ")\n" + d.wilaya + ", " + d.commune +
        "\n" + d.quantite + " paire(s) – total " + d.total + " DA");
    }
    return ContentService.createTextOutput("ok");
  } finally {
    lock.releaseLock();
  }
}

// Permet de tester l'adresse dans le navigateur : elle doit afficher "Le service fonctionne"
function doGet() {
  return ContentService.createTextOutput("Le service fonctionne");
}
