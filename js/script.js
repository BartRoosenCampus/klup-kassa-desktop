let huidigeBon = [];
let beschikbareProducten = [];
let actieveCategorie = 'Alle';

let pendingAfrekening = null;

function getProductCategories(prod) {
    if (Array.isArray(prod.categorie)) {
        return prod.categorie;
    } else if (prod.categorie) {
        return [prod.categorie];
    }
    return [];
}

async function laadProducten() {
    try {
        // Aangepaste prijslijst (bewaard in deze browser) heeft voorrang op producten.json
        let opgeslagen = null;
        try {
            opgeslagen = JSON.parse(localStorage.getItem('producten_aangepast'));
        } catch (e) {
            opgeslagen = null;
        }

        if (Array.isArray(opgeslagen)) {
            beschikbareProducten = opgeslagen;
        } else {
            let response = await fetch('json/producten.json');
            if (!response.ok) throw new Error('Kon producten.json niet laden');
            beschikbareProducten = await response.json();
        }

        bouwCategorieFilters();
        bouwProductKnoppen();
    } catch (error) {
        console.error(error);
    }
}

function bouwCategorieFilters() {
    let filterContainer = document.getElementById('categorieFilter');
    if (!filterContainer) return;
    filterContainer.innerHTML = '';

    let alleCatSet = new Set();
    beschikbareProducten.forEach(p => {
        getProductCategories(p).forEach(c => alleCatSet.add(c));
    });

    let categorieen = ['Alle', ...alleCatSet];

    categorieen.forEach(cat => {
        let btn = document.createElement('button');
        btn.className = `cat-btn ${cat === actieveCategorie ? 'active' : ''}`;
        btn.innerText = cat;
        btn.onclick = () => {
            actieveCategorie = cat;
            bouwCategorieFilters();
            bouwProductKnoppen();
        };
        filterContainer.appendChild(btn);
    });
}

function bouwProductKnoppen() {
    let grid = document.getElementById('productGrid');
    if (!grid) return;
    grid.innerHTML = '';

    let gefilterd = actieveCategorie === 'Alle'
        ? beschikbareProducten
        : beschikbareProducten.filter(p => getProductCategories(p).includes(actieveCategorie));

    gefilterd.forEach(prod => {
        let btn = document.createElement('button');
        btn.className = 'product-btn';
        btn.style.backgroundColor = prod.kleur || '#28a745';
        btn.innerHTML = `${prod.naam} <span class="product-prijs">&euro; ${prod.prijs.toFixed(2)}</span>`;
        btn.onclick = () => voegToe(prod.naam, prod.prijs);
        grid.appendChild(btn);
    });
}

function voegToe(naam, prijs) {
    let bestaandItem = huidigeBon.find(item => item.naam === naam);
    if (bestaandItem) {
        bestaandItem.aantal++;
    } else {
        huidigeBon.push({ naam: naam, prijs: prijs, aantal: 1 });
    }
    updateBonScherm();
}

function verhoogAantal(index) {
    let item = huidigeBon[index];
    if (!item) return;
    item.aantal++;
    updateBonScherm();
}

function verlaagAantal(index) {
    let item = huidigeBon[index];
    if (!item) return;
    item.aantal--;
    // Bij 0 stuks verdwijnt de regel van de bon
    if (item.aantal <= 0) {
        huidigeBon.splice(index, 1);
    }
    updateBonScherm();
}

function verwijderItem(index) {
    huidigeBon.splice(index, 1);
    updateBonScherm();
}

function updateBonScherm() {
    let bonBody = document.getElementById('bonBody');
    let totaalPrijsEl = document.getElementById('totaalPrijs');
    if (!bonBody || !totaalPrijsEl) return;
    bonBody.innerHTML = '';

    let totaal = 0;

    huidigeBon.forEach((item, index) => {
        let subtotaal = item.prijs * item.aantal;
        totaal += subtotaal;

        let row = `<tr>
            <td>${item.naam}</td>
            <td>
                <div style="display: flex; align-items: center; gap: 6px;">
                    <button class="btn btn-secondary btn-small" style="flex: 0 0 auto; min-width: 30px;" onclick="verlaagAantal(${index})" title="Aantal verlagen">&minus;</button>
                    <span style="min-width: 20px; text-align: center;">${item.aantal}</span>
                    <button class="btn btn-primary btn-small" style="flex: 0 0 auto; min-width: 30px;" onclick="verhoogAantal(${index})" title="Aantal verhogen">+</button>
                </div>
            </td>
            <td>&euro; ${subtotaal.toFixed(2)}</td>
            <td><button class="btn btn-danger btn-small" onclick="verwijderItem(${index})" title="Verwijder regel">X</button></td>
        </tr>`;
        bonBody.innerHTML += row;
    });

    totaalPrijsEl.innerText = totaal.toFixed(2);
}

function wisHuidigeBon() {
    huidigeBon = [];
    updateBonScherm();
}

// --- PRIJSLIJST BEHEREN ---

let bewerkProductIndex = null;

// Zet elke geldige CSS-kleur (naam of hex) om naar #rrggbb voor de kleurkiezer
function naarHex(kleur) {
    let standaard = '#28a745';
    try {
        let ctx = document.createElement('canvas').getContext('2d');
        ctx.fillStyle = standaard;
        ctx.fillStyle = kleur || standaard;
        return /^#[0-9a-f]{6}$/i.test(ctx.fillStyle) ? ctx.fillStyle : standaard;
    } catch (e) {
        return standaard;
    }
}

// Toegangscode voor het aanpassen van de prijslijst: pas hieronder aan naar je eigen code
const PRIJSLIJST_CODE = '19720508';

function openCodeModal() {
    let input = document.getElementById('codeInput');
    input.value = '';
    document.getElementById('codeFout').style.display = 'none';
    document.getElementById('codeModal').style.display = 'flex';
    input.focus();
}

function sluitCodeModal() {
    document.getElementById('codeModal').style.display = 'none';
    document.getElementById('codeInput').value = '';
}

function controleerCode() {
    let input = document.getElementById('codeInput');

    if (input.value === PRIJSLIJST_CODE) {
        sluitCodeModal();
        openPrijslijstModal();
    } else {
        document.getElementById('codeFout').style.display = 'block';
        input.value = '';
        input.focus();
    }
}

function openPrijslijstModal() {
    toonPrijslijstLijst();
    document.getElementById('prijslijstModal').style.display = 'flex';
}

function sluitPrijslijstModal() {
    document.getElementById('prijslijstModal').style.display = 'none';
}

function toonPrijslijstLijst() {
    document.getElementById('prijslijstFormView').style.display = 'none';
    document.getElementById('prijslijstLijstView').style.display = 'block';
    bewerkProductIndex = null;
    renderPrijslijst();
}

function renderPrijslijst() {
    let tbody = document.getElementById('prijslijstBody');
    if (!tbody) return;
    tbody.innerHTML = '';

    if (beschikbareProducten.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4" style="color: var(--text-muted);">Geen producten</td></tr>';
        return;
    }

    beschikbareProducten.forEach((prod, index) => {
        let row = document.createElement('tr');

        let naamTd = document.createElement('td');
        let dot = document.createElement('span');
        dot.style.display = 'inline-block';
        dot.style.width = '10px';
        dot.style.height = '10px';
        dot.style.borderRadius = '50%';
        dot.style.marginRight = '8px';
        dot.style.backgroundColor = prod.kleur || '#28a745';
        naamTd.appendChild(dot);
        naamTd.append(prod.naam);
        row.appendChild(naamTd);

        let catTd = document.createElement('td');
        catTd.style.color = 'var(--text-muted)';
        catTd.innerText = getProductCategories(prod).join(', ') || '-';
        row.appendChild(catTd);

        let prijsTd = document.createElement('td');
        prijsTd.style.cssText = 'text-align: right; white-space: nowrap;';
        prijsTd.innerText = `€ ${Number(prod.prijs).toFixed(2)}`;
        row.appendChild(prijsTd);

        let actieTd = document.createElement('td');
        actieTd.style.cssText = 'text-align: right; white-space: nowrap;';

        let aanpasBtn = document.createElement('button');
        aanpasBtn.className = 'btn btn-warning btn-small';
        aanpasBtn.style.marginRight = '4px';
        aanpasBtn.innerText = 'Aanpassen';
        aanpasBtn.addEventListener('click', () => openProductFormulier(index));
        actieTd.appendChild(aanpasBtn);

        let verwijderBtn = document.createElement('button');
        verwijderBtn.className = 'btn btn-danger btn-small';
        verwijderBtn.innerText = 'Verwijderen';
        verwijderBtn.addEventListener('click', () => verwijderProduct(index));
        actieTd.appendChild(verwijderBtn);

        row.appendChild(actieTd);
        tbody.appendChild(row);
    });
}

// index = null betekent: nieuw product toevoegen
function openProductFormulier(index) {
    bewerkProductIndex = index;
    let prod = index === null ? null : beschikbareProducten[index];

    document.getElementById('productFormTitel').innerText = prod ? 'Product aanpassen' : 'Nieuw product';
    document.getElementById('prodNaam').value = prod ? prod.naam : '';
    document.getElementById('prodPrijs').value = prod ? Number(prod.prijs).toFixed(2) : '';
    document.getElementById('prodCategorie').value = prod ? getProductCategories(prod).join(', ') : '';
    document.getElementById('prodKleur').value = naarHex(prod ? prod.kleur : null);

    let alleCat = [...new Set(beschikbareProducten.flatMap(p => getProductCategories(p)))];
    document.getElementById('prodCategorieHint').innerText =
        alleCat.length ? `Bestaande categorieën: ${alleCat.join(', ')}` : '';

    document.getElementById('prijslijstLijstView').style.display = 'none';
    document.getElementById('prijslijstFormView').style.display = 'block';
    document.getElementById('prodNaam').focus();
}

function bevestigProductFormulier() {
    let naam = document.getElementById('prodNaam').value.trim();
    let prijs = parseFloat(document.getElementById('prodPrijs').value.replace(',', '.'));
    let categorieen = document.getElementById('prodCategorie').value
        .split(',')
        .map(c => c.trim())
        .filter(c => c !== '');
    let kleur = document.getElementById('prodKleur').value;

    if (!naam) {
        alert('Geef een naam in voor het product!');
        return;
    }
    if (isNaN(prijs) || prijs < 0) {
        alert('Geef een geldige prijs in!');
        return;
    }

    let dubbel = beschikbareProducten.some((p, i) =>
        i !== bewerkProductIndex && p.naam.trim().toLowerCase() === naam.toLowerCase());
    if (dubbel) {
        alert('Er bestaat al een product met deze naam!');
        return;
    }

    let product = bewerkProductIndex === null ? {} : { ...beschikbareProducten[bewerkProductIndex] };
    product.naam = naam;
    product.prijs = Math.round(prijs * 100) / 100;
    product.kleur = kleur;
    if (categorieen.length > 0) {
        product.categorie = categorieen;
    } else {
        delete product.categorie;
    }

    if (bewerkProductIndex === null) {
        beschikbareProducten.push(product);
    } else {
        beschikbareProducten[bewerkProductIndex] = product;
    }

    slaProductenOp();
    toonPrijslijstLijst();
}

function verwijderProduct(index) {
    let prod = beschikbareProducten[index];
    if (!prod) return;

    if (confirm(`Product "${prod.naam}" verwijderen uit de prijslijst?`)) {
        beschikbareProducten.splice(index, 1);
        slaProductenOp();
    }
}

function slaProductenOp() {
    localStorage.setItem('producten_aangepast', JSON.stringify(beschikbareProducten));

    let bestaandeCat = new Set(beschikbareProducten.flatMap(p => getProductCategories(p)));
    if (actieveCategorie !== 'Alle' && !bestaandeCat.has(actieveCategorie)) {
        actieveCategorie = 'Alle';
    }

    bouwCategorieFilters();
    bouwProductKnoppen();
    renderPrijslijst();
}

// Download de huidige prijslijst als producten.json (om het originele bestand te vervangen)
function exporteerProducten() {
    let dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(beschikbareProducten, null, 4));
    let downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", "producten.json");
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
}

// Aanpassingen weggooien en terug de originele producten.json gebruiken
async function resetProducten() {
    if (confirm('Alle aanpassingen aan de prijslijst weggooien en terug de originele producten.json gebruiken?')) {
        localStorage.removeItem('producten_aangepast');
        await laadProducten();
        renderPrijslijst();
    }
}

// --- DRANKKAART: AANTAL VAKJES BEREKENEN ---

// Aantal vakjes per drankje (1 vakje = € 2).
// € 2 of € 2,50 => 1 vakje, € 4 of meer => 2 vakjes, andere prijzen => onbekend (null)
function vakjesPerDrankje(prijs) {
    let cent = Math.round(prijs * 100);
    if (cent === 200 || cent === 250) return 1;
    if (cent >= 400) return 2;
    return null;
}

function berekenDrankkaartVakjes(items) {
    let totaal = 0;
    let onbekend = [];

    // Zitten er items van € 3 tussen, dan worden alle items van € 3 en € 1 samen berekend:
    // totaalbedrag delen door 2 (1 vakje = € 2), naar boven afgerond
    let heeftDrieEuro = items.some(i => Math.round(i.prijs * 100) === 300);
    let groepCent = 0;

    items.forEach(item => {
        let cent = Math.round(item.prijs * 100);

        if (cent === 300 || (heeftDrieEuro && cent === 100)) {
            groepCent += cent * item.aantal;
            return;
        }

        let vakjes = vakjesPerDrankje(item.prijs);
        if (vakjes === null) {
            onbekend.push(item);
        } else {
            totaal += vakjes * item.aantal;
        }
    });

    totaal += Math.ceil(groepCent / 200);

    return { mogelijk: onbekend.length === 0, vakjes: totaal, onbekend: onbekend };
}

function toonDrankkaartInfo(items) {
    let el = document.getElementById('drankkaartInfo');
    if (!el) return;
    el.innerHTML = '';

    let resultaat = berekenDrankkaartVakjes(items);

    if (resultaat.mogelijk) {
        el.style.borderLeftColor = 'var(--success)';
        let strong = document.createElement('strong');
        strong.innerText = `${resultaat.vakjes} ${resultaat.vakjes === 1 ? 'vakje' : 'vakjes'}`;
        el.append('Drankkaart: duid ', strong, ' aan.');
    } else {
        el.style.borderLeftColor = 'var(--warning)';
        let lijst = resultaat.onbekend
            .map(i => `${i.naam} (€ ${i.prijs.toFixed(2)})`)
            .join(', ');
        let strong = document.createElement('strong');
        strong.innerText = 'kan niet berekenen hoeveel vakjes';
        el.append('Drankkaart: ', strong, `. Bevat: ${lijst}`);
    }
}

// --- BETAALMETHODE MODAL ---

function vraagBetaalmethodeDirect() {
    if (huidigeBon.length === 0) {
        alert("De bon is leeg!");
        return;
    }

    let totaalBedrag = huidigeBon.reduce((sum, i) => sum + (i.prijs * i.aantal), 0);
    pendingAfrekening = {
        type: 'direct',
        items: [...huidigeBon],
        bronInfo: 'Directe Verkoop',
        totaal: totaalBedrag
    };

    document.getElementById('betaalInfoTekst').innerText = `Afrekenen van directe verkoop (&euro; ${totaalBedrag.toFixed(2)})`;
    toonDrankkaartInfo(pendingAfrekening.items);
    document.getElementById('betaalModal').style.display = 'flex';
}

function vraagBetaalmethodeTafel(naam) {
    let openstaande = JSON.parse(localStorage.getItem('open_rekeningen')) || [];
    let bestellingenVanNaam = openstaande.filter(r => r.naam === naam);

    let alleGecombineerdeItems = [];
    let totaalBedrag = 0;

    bestellingenVanNaam.forEach(rek => {
        totaalBedrag += parseFloat(rek.totaal);
        rek.items.forEach(item => {
            let bestaand = alleGecombineerdeItems.find(i => i.naam === item.naam);
            if (bestaand) {
                bestaand.aantal += item.aantal;
            } else {
                alleGecombineerdeItems.push({ ...item });
            }
        });
    });

    pendingAfrekening = {
        type: 'tafel',
        naam: naam,
        items: alleGecombineerdeItems,
        bronInfo: `Tafel/Naam: ${naam}`,
        totaal: totaalBedrag
    };

    document.getElementById('betaalInfoTekst').innerText = `Hele rekening van "${naam}" afrekenen (&euro; ${totaalBedrag.toFixed(2)})`;
    toonDrankkaartInfo(pendingAfrekening.items);
    document.getElementById('betaalModal').style.display = 'flex';
}

// Eén enkele regel (bestelling) van een openstaande rekening afrekenen
function vraagBetaalmethodeRegel(index) {
    let openstaande = JSON.parse(localStorage.getItem('open_rekeningen')) || [];
    let rek = openstaande[index];
    if (!rek) return;

    pendingAfrekening = {
        type: 'regel',
        id: rek.id,
        naam: rek.naam,
        items: rek.items.map(i => ({ ...i })),
        bronInfo: `Tafel/Naam: ${rek.naam}`,
        totaal: parseFloat(rek.totaal)
    };

    document.getElementById('betaalInfoTekst').innerText = `Bestelling van "${rek.naam}" (${rek.tijdstip}) afrekenen (€ ${parseFloat(rek.totaal).toFixed(2)})`;
    toonDrankkaartInfo(pendingAfrekening.items);
    document.getElementById('betaalModal').style.display = 'flex';
}

function sluitBetaalModal() {
    document.getElementById('betaalModal').style.display = 'none';
    pendingAfrekening = null;
}

function kiesBetaalmethode(methode) {
    if (!pendingAfrekening) return;

    slaBestellingOpInGeschiedenis(pendingAfrekening.items, pendingAfrekening.bronInfo, methode);

    if (pendingAfrekening.type === 'direct') {
        wisHuidigeBon();
    } else if (pendingAfrekening.type === 'tafel') {
        let openstaande = JSON.parse(localStorage.getItem('open_rekeningen')) || [];
        let overgebleven = openstaande.filter(r => r.naam !== pendingAfrekening.naam);
        localStorage.setItem('open_rekeningen', JSON.stringify(overgebleven));
        laadOpenstaandeRekeningen();
    } else if (pendingAfrekening.type === 'regel') {
        let openstaande = JSON.parse(localStorage.getItem('open_rekeningen')) || [];
        let overgebleven = openstaande.filter(r => r.id !== pendingAfrekening.id);
        localStorage.setItem('open_rekeningen', JSON.stringify(overgebleven));
        laadOpenstaandeRekeningen();
    }

    sluitBetaalModal();
}

// --- MODAL VOOR NIEUWE BESTELLING OP NAAM ---

function openNaamModal() {
    if (huidigeBon.length === 0) {
        alert("De bon is leeg!");
        return;
    }

    let containerEl = document.getElementById('bestaandeNamenKnoppen');
    if (!containerEl) return;
    containerEl.innerHTML = '';

    let openstaande = JSON.parse(localStorage.getItem('open_rekeningen')) || [];
    let uniekeNamen = [...new Set(openstaande.map(r => r.naam))];

    if (uniekeNamen.length === 0) {
        containerEl.innerHTML = '<span style="font-size: 13px; color: var(--text-muted);">Geen openstaande rekeningen</span>';
    } else {
        uniekeNamen.forEach(naam => {
            let btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'btn';
            btn.innerText = naam;
            btn.addEventListener('click', () => {
                sluitNaamModal();
                bewaarOpNaam(naam);
            });
            containerEl.appendChild(btn);
        });
    }

    document.getElementById('nieuweNaamInput').value = '';
    document.getElementById('naamModal').style.display = 'flex';
}

function sluitNaamModal() {
    let modal = document.getElementById('naamModal');
    if (modal) modal.style.display = 'none';
}

function bevestigNieuweNaam() {
    let getypteNaam = document.getElementById('nieuweNaamInput').value.trim();

    if (!getypteNaam || getypteNaam === "") {
        alert("Typ een nieuwe naam of tafel in!");
        return;
    }

    sluitNaamModal();
    bewaarOpNaam(getypteNaam);
}

function bewaarOpNaam(naam) {
    let openstaande = JSON.parse(localStorage.getItem('open_rekeningen')) || [];
    let totaalBedrag = huidigeBon.reduce((sum, i) => sum + (i.prijs * i.aantal), 0);

    let nu = new Date();
    let datumStr = nu.toLocaleDateString('nl-NL', { day: '2-digit', month: '2-digit', year: 'numeric' });
    let tijdStr = nu.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    let datumTijdStr = `${datumStr} ${tijdStr}`;

    let nieuweInvoer = {
        id: Date.now(),
        naam: naam,
        tijdstip: datumTijdStr,
        items: JSON.parse(JSON.stringify(huidigeBon)),
        totaal: totaalBedrag.toFixed(2)
    };

    openstaande.push(nieuweInvoer);
    localStorage.setItem('open_rekeningen', JSON.stringify(openstaande));
    wisHuidigeBon();
    laadOpenstaandeRekeningen();
}

// --- DYNAMISCH GEGENEREERDE MODAL VOOR "ZET OP..." ---

function openHernoemModal(globalIndex) {
    let openstaande = JSON.parse(localStorage.getItem('open_rekeningen')) || [];
    let rek = openstaande[globalIndex];
    if (!rek) return;

    let oudeModal = document.getElementById('dynamischHernoemModal');
    if (oudeModal) oudeModal.remove();

    let modal = document.createElement('div');
    modal.id = 'dynamischHernoemModal';
    modal.className = 'modal';
    modal.style.display = 'flex';

    let content = document.createElement('div');
    content.className = 'modal-content';

    let title = document.createElement('h3');
    title.innerText = 'Zet op andere naam / tafel';
    content.appendChild(title);

    let info = document.createElement('p');
    info.style.fontSize = '14px';
    info.style.color = 'var(--text-muted)';
    info.style.marginBottom = '15px';
    info.innerText = `Bestelling van "${rek.naam}" (€ ${rek.totaal}) verplaatsen als nieuwe regel naar:`;
    content.appendChild(info);

    let group1 = document.createElement('div');
    group1.className = 'form-group';
    let label1 = document.createElement('label');
    label1.innerText = 'Kies bestaande naam / tafel:';
    group1.appendChild(label1);

    let btnGrid = document.createElement('div');
    btnGrid.className = 'modal-btn-grid';

    let uniekeNamen = [...new Set(openstaande.map(r => r.naam))].filter(n => n !== rek.naam);

    if (uniekeNamen.length === 0) {
        btnGrid.innerHTML = '<span style="font-size: 13px; color: var(--text-muted);">Geen andere openstaande rekeningen</span>';
    } else {
        uniekeNamen.forEach(naam => {
            let btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'btn';
            btn.innerText = naam;
            btn.addEventListener('click', () => {
                verplaatsNaarNaam(globalIndex, naam);
                modal.remove();
            });
            btnGrid.appendChild(btn);
        });
    }
    group1.appendChild(btnGrid);
    content.appendChild(group1);

    let sep = document.createElement('div');
    sep.style.cssText = 'text-align: center; margin: 15px 0; font-weight: bold; color: #aaa;';
    sep.innerText = 'OF';
    content.appendChild(sep);

    let group2 = document.createElement('div');
    group2.className = 'form-group';
    let label2 = document.createElement('label');
    label2.innerText = 'Nieuwe naam / tafel invoeren:';
    group2.appendChild(label2);

    let inputRow = document.createElement('div');
    inputRow.style.cssText = 'display: flex; gap: 8px;';

    let input = document.createElement('input');
    input.type = 'text';
    input.className = 'form-control';
    input.placeholder = 'Bijv. Tafel 5 of Jan';
    inputRow.appendChild(input);

    let saveBtn = document.createElement('button');
    saveBtn.className = 'btn btn-primary';
    saveBtn.style.flex = '0 0 100px';
    saveBtn.innerText = 'Verplaats';
    saveBtn.addEventListener('click', () => {
        let nieuweNaam = input.value.trim();
        if (!nieuweNaam) {
            alert('Typ een nieuwe naam of tafel in!');
            return;
        }
        verplaatsNaarNaam(globalIndex, nieuweNaam);
        modal.remove();
    });
    inputRow.appendChild(saveBtn);
    group2.appendChild(inputRow);
    content.appendChild(group2);

    let actions = document.createElement('div');
    actions.className = 'actions';
    actions.style.marginTop = '20px';

    let cancelBtn = document.createElement('button');
    cancelBtn.className = 'btn btn-danger full-width';
    cancelBtn.innerText = 'Annuleren';
    cancelBtn.addEventListener('click', () => {
        modal.remove();
    });
    actions.appendChild(cancelBtn);
    content.appendChild(actions);

    modal.appendChild(content);
    document.body.appendChild(modal);
}

function verplaatsNaarNaam(index, nieuweNaam) {
    let openstaande = JSON.parse(localStorage.getItem('open_rekeningen')) || [];
    let teVerplaatsenRekening = openstaande[index];

    if (!teVerplaatsenRekening) return;

    teVerplaatsenRekening.naam = nieuweNaam;

    localStorage.setItem('open_rekeningen', JSON.stringify(openstaande));
    laadOpenstaandeRekeningen();
}

// --- OVERIGE FUNCTIES ---

// Compact overzicht (naam/tafel + totaalbedrag) op het kassascherm
function updateOpenOverzicht(tafels) {
    let overzichtBody = document.getElementById('openOverzichtBody');
    if (!overzichtBody) return;
    overzichtBody.innerHTML = '';

    let namen = Object.keys(tafels);

    if (namen.length === 0) {
        overzichtBody.innerHTML = '<tr><td colspan="3" style="color: var(--text-muted);">Geen openstaande rekeningen</td></tr>';
        return;
    }

    namen.forEach(naam => {
        let row = document.createElement('tr');

        let naamTd = document.createElement('td');
        let strong = document.createElement('strong');
        strong.innerText = naam;
        naamTd.appendChild(strong);
        row.appendChild(naamTd);

        let totaalTd = document.createElement('td');
        totaalTd.style.cssText = 'text-align: right; white-space: nowrap;';
        totaalTd.innerHTML = `&euro; ${tafels[naam].totaalBedrag.toFixed(2)}`;
        row.appendChild(totaalTd);

        let actieTd = document.createElement('td');
        actieTd.style.cssText = 'text-align: right; white-space: nowrap;';
        let afrekenBtn = document.createElement('button');
        afrekenBtn.className = 'btn btn-primary btn-small';
        afrekenBtn.innerText = 'Afrekenen';
        afrekenBtn.addEventListener('click', () => vraagBetaalmethodeTafel(naam));
        actieTd.appendChild(afrekenBtn);
        row.appendChild(actieTd);

        overzichtBody.appendChild(row);
    });
}

function laadOpenstaandeRekeningen() {
    let tbody = document.getElementById('openRekeningenBody');
    if (!tbody) return;
    tbody.innerHTML = '';

    let openstaande = JSON.parse(localStorage.getItem('open_rekeningen')) || [];

    let tafels = {};
    openstaande.forEach((rek) => {
        if (!tafels[rek.naam]) {
            tafels[rek.naam] = { bestellingen: [], totaalBedrag: 0 };
        }
        tafels[rek.naam].bestellingen.push(rek);
        tafels[rek.naam].totaalBedrag += parseFloat(rek.totaal);
    });

    let aantalOpen = Object.keys(tafels).length;
    let badgeEl = document.getElementById('openCountBadge');
    if (badgeEl) {
        if (aantalOpen > 0) {
            badgeEl.innerText = aantalOpen;
            badgeEl.style.display = 'inline-block';
        } else {
            badgeEl.style.display = 'none';
        }
    }

    updateOpenOverzicht(tafels);

    if (openstaande.length === 0) return;

    for (let naam in tafels) {
        let tafelData = tafels[naam];

        tafelData.bestellingen.forEach((rek) => {
            let itemList = rek.items.map(i => `${i.aantal}x ${i.naam}`).join(', ');
            let globalIndex = openstaande.findIndex(item => item.id === rek.id);

            let row = `<tr>
                <td><strong>${rek.naam}</strong></td>
                <td>${rek.tijdstip}</td>
                <td>${itemList}</td>
                <td>&euro; ${rek.totaal}</td>
                <td>
                    <div style="display: flex; gap: 4px;">
                        <button class="btn btn-primary btn-small btn-afrekenen-regel" data-index="${globalIndex}" title="Enkel deze regel afrekenen">
                            Afrekenen
                        </button>
                        <button class="btn btn-warning btn-small btn-zet-op" data-index="${globalIndex}" title="Verplaats naar andere naam/tafel">
                            Verplaats
                        </button>
                        <button class="btn btn-danger btn-small btn-verwijder-regel" data-index="${globalIndex}" title="Verwijder deze regel">
                            Verwijder
                        </button>
                    </div>
                </td>
            </tr>`;
            tbody.innerHTML += row;
        });

        let totaalTafelBedrag = tafelData.totaalBedrag.toFixed(2);
        let totalRow = `<tr class="total-row">
            <td colspan="3">Totaal te betalen voor <strong>${naam}</strong></td>
            <td>&euro; ${totaalTafelBedrag}</td>
            <td>
                <button class="btn btn-primary btn-small btn-afrekenen-tafel" data-naam="${naam}">Afrekenen</button>
            </td>
        </tr>`;
        tbody.innerHTML += totalRow;
    }

    document.querySelectorAll('.btn-afrekenen-regel').forEach(btn => {
        btn.addEventListener('click', (e) => {
            let index = parseInt(e.currentTarget.getAttribute('data-index'));
            vraagBetaalmethodeRegel(index);
        });
    });

    document.querySelectorAll('.btn-zet-op').forEach(btn => {
        btn.addEventListener('click', (e) => {
            let index = parseInt(e.currentTarget.getAttribute('data-index'));
            openHernoemModal(index);
        });
    });

    document.querySelectorAll('.btn-verwijder-regel').forEach(btn => {
        btn.addEventListener('click', (e) => {
            let index = parseInt(e.currentTarget.getAttribute('data-index'));
            verwijderOpenstaandeRegel(index);
        });
    });

    document.querySelectorAll('.btn-afrekenen-tafel').forEach(btn => {
        btn.addEventListener('click', (e) => {
            let naam = e.currentTarget.getAttribute('data-naam');
            vraagBetaalmethodeTafel(naam);
        });
    });
}

function verwijderOpenstaandeRegel(index) {
    let openstaande = JSON.parse(localStorage.getItem('open_rekeningen')) || [];
    let rek = openstaande[index];

    if (confirm(`Weet je zeker dat je deze bestelling van "${rek.naam}" (&euro; ${rek.totaal}) wilt verwijderen?`)) {
        openstaande.splice(index, 1);
        localStorage.setItem('open_rekeningen', JSON.stringify(openstaande));
        laadOpenstaandeRekeningen();
    }
}

function slaBestellingOpInGeschiedenis(itemsArray, bronInfo, betaalmethode) {
    let totaalBedrag = itemsArray.reduce((sum, item) => sum + (item.prijs * item.aantal), 0);

    let nu = new Date();
    let datumStr = nu.toLocaleDateString('nl-NL', { day: '2-digit', month: '2-digit', year: 'numeric' });
    let tijdStr = nu.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    let bestelling = {
        datum: datumStr,
        tijdstip: tijdStr,
        tafelNaam: bronInfo,
        items: [...itemsArray],
        totaal: totaalBedrag.toFixed(2),
        betaalmethode: betaalmethode || 'Onbekend'
    };

    let geschiedenis = JSON.parse(localStorage.getItem('kassa_bestellingen')) || [];
    geschiedenis.unshift(bestelling);
    localStorage.setItem('kassa_bestellingen', JSON.stringify(geschiedenis));

    laadGeschiedenis();
}

function laadGeschiedenis() {
    let tbody = document.getElementById('geschiedenisBody');
    if (!tbody) return;
    tbody.innerHTML = '';

    let geschiedenis = JSON.parse(localStorage.getItem('kassa_bestellingen')) || [];

    geschiedenis.forEach(b => {
        let itemList = b.items.map(i => `${i.aantal}x ${i.naam}`).join(', ');
        let tafelInfo = b.tafelNaam || "Directe Verkoop";
        let datumVal = b.datum || "-";
        let tijdVal = b.tijdstip || "-";
        let methodeVal = b.betaalmethode || "-";

        let row = `<tr>
            <td>${datumVal}</td>
            <td>${tijdVal}</td>
            <td><strong>${tafelInfo}</strong></td>
            <td>${itemList}</td>
            <td>&euro; ${b.totaal}</td>
            <td>${methodeVal}</td>
        </tr>`;
        tbody.innerHTML += row;
    });
}

function wisGeschiedenis() {
    let geschiedenis = JSON.parse(localStorage.getItem('kassa_bestellingen')) || [];

    if (geschiedenis.length === 0) {
        alert("Er is geen geschiedenis om te wissen of exporteren.");
        return;
    }

    if (confirm("Wil je de geschiedenis wissen? Er wordt eerst automatisch een JSON-export gedownload.")) {
        // Exporteer naar JSON
        let dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(geschiedenis, null, 2));
        let downloadAnchor = document.createElement('a');
        downloadAnchor.setAttribute("href", dataStr);

        let datumNu = new Date().toISOString().slice(0, 10);
        downloadAnchor.setAttribute("download", `kassa_geschiedenis_${datumNu}.json`);
        document.body.appendChild(downloadAnchor);
        downloadAnchor.click();
        downloadAnchor.remove();

        // Wis daarna de geschiedenis
        localStorage.removeItem('kassa_bestellingen');
        laadGeschiedenis();
    }
}

window.onload = function() {
    laadProducten();
    laadOpenstaandeRekeningen();
    laadGeschiedenis();
};
