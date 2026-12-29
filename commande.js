/* commande.js : page de commande (commander.html) */

const form     = $("order-form");
const wilaya   = $("wilaya");
const delivery = $("delivery");
const quantity = $("quantity");
const address  = $("address");

// Liste des wilayas : "16 - Alger", etc.
wilaya.innerHTML = '<option value="">Choisir…</option>' +
  WILAYAS.map((nom, i) => `<option value="${nom}">${String(i + 1).padStart(2, "0")} - ${nom}</option>`).join("");

// Modes de livraison avec leur prix
delivery.innerHTML = Object.entries(CONFIG.delivery)
  .map(([cle, d]) => `<option value="${cle}">${d.label} (${formatDA(d.fee)})</option>`).join("");

// Calcul du prix (se met à jour en direct)
function updateSummary() {
  const qty   = Math.max(1, Number(quantity.value) || 1);
  const tier  = tierFor(qty);
  const items = qty * tier.price;
  const fee   = CONFIG.delivery[delivery.value].fee;
  $("sum-label").textContent    = tier.name === "Détail" ? "Lunettes" : `Lunettes (tarif ${tier.name.toLowerCase()})`;
  $("sum-items").textContent    = `${qty} × ${formatDA(tier.price)} = ${formatDA(items)}`;
  $("sum-delivery").textContent = formatDA(fee);
  $("sum-total").textContent    = formatDA(items + fee);

  // L'adresse complète n'est obligatoire que pour la livraison à domicile
  const domicile = delivery.value === "domicile";
  address.required = domicile;
  $("address-label").style.display = domicile ? "" : "none";
}
quantity.addEventListener("input", updateSummary);
delivery.addEventListener("change", updateSummary);

// Prépare la page : la quantité vient du lien (commander.html?qty=4)
function showOrder(qty) {
  quantity.value = Math.max(1, Number(qty) || 1);
  form.hidden = false;
  $("order-done").hidden = true;
  updateSummary();
}
showOrder(new URLSearchParams(location.search).get("qty"));

// Envoi : la commande est envoyée vers Google Sheets (voir le guide Google Sheets)
form.addEventListener("submit", async (e) => {
  e.preventDefault();                       // empêche le rechargement de la page
  const d = Object.fromEntries(new FormData(form));   // toutes les réponses dans un objet
  if (d.website) return;                    // piège anti-spam rempli = robot : on ignore

  const qty  = Math.max(1, Number(d.quantity));
  const tier = tierFor(qty);
  const fee  = CONFIG.delivery[d.delivery].fee;

  // Les colonnes du tableau Google Sheets
  const order = {
    nom: d.fullname.trim(), telephone: d.phone, wilaya: d.wilaya, commune: d.commune.trim(),
    adresse: d.delivery === "domicile" ? d.address.trim() : "",
    livraison: CONFIG.delivery[d.delivery].label,
    quantite: qty, tarif: tier.name, prix_unitaire: tier.price,
    frais_livraison: fee, total: qty * tier.price + fee, remarque: (d.note || "").trim()
  };

  const bouton = $("submit-btn");
  bouton.disabled = true; bouton.textContent = "Envoi en cours…";   // évite le double clic
  $("order-error").hidden = true;

  try {
    if (CONFIG.sheetsUrl) {
      // no-cors + text/plain : la méthode qui marche avec Google Apps Script
      await fetch(CONFIG.sheetsUrl, {
        method: "POST", mode: "no-cors",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(order)
      });
    }
    $("done-text").textContent =
      `${qty} paire(s) – total à payer à la livraison : ${formatDA(order.total)}. ` +
      `Nous vous appellerons au ${order.telephone} pour confirmer votre commande.`;
    $("test-note").hidden = Boolean(CONFIG.sheetsUrl);   // visible seulement en mode test
    form.hidden = true;
    $("order-done").hidden = false;
    window.scrollTo(0, 0);
  } catch (err) {
    $("order-error").hidden = false;        // problème de connexion
  } finally {
    bouton.disabled = false; bouton.textContent = "Confirmer la commande";
  }
});
