function openTradeModal() {
    const me = players.at(currentPlayer);
    const partnerSelect = document.getElementById("trade-partner");
    partnerSelect.innerHTML = "";

    const opponents = players.filter(p => p.id !== me.id && !p.bankrupt);
    if (opponents.length === 0) return;

    opponents.forEach(opp => {
        partnerSelect.innerHTML += `<option value="${opp.id}">${opp.name} (${opp.money} HS)</option>`;
    });

    document.getElementById("trade-give-money").value = 0;
    document.getElementById("trade-get-money").value = 0;
    populateTradeLists();
    document.getElementById("trade-modal").style.display = "flex";
}

function closeTradeModal() {
    document.getElementById("trade-modal").style.display = "none";
}

function populateTradeLists() {
    const me = players.at(currentPlayer);
    const partnerId = parseInt(document.getElementById("trade-partner").value);

    const giveSelect = document.getElementById("trade-give-prop");
    const getSelect = document.getElementById("trade-get-prop");

    giveSelect.innerHTML = `<option value="-1">-- Nessuna proprietà --</option>`;
    getSelect.innerHTML = `<option value="-1">-- Nessuna proprietà --</option>`;

    tiles.forEach((t, idx) => {
        // Si possono scambiare solo proprietà senza costruzioni (houses === 0)
        if (t.owner === me.id && (!t.houses || t.houses === 0)) {
            giveSelect.innerHTML += `<option value="${idx}">${t.name} (${t.color})</option>`;
        }
        if (t.owner === partnerId && (!t.houses || t.houses === 0)) {
            getSelect.innerHTML += `<option value="${idx}">${t.name} (${t.color})</option>`;
        }
    });
}

function executeTrade() {
    const me = players.at(currentPlayer);
    const partnerId = parseInt(document.getElementById("trade-partner").value);
    const partner = players.at(partnerId);

    const givePropIdx = parseInt(document.getElementById("trade-give-prop").value);
    const getPropIdx = parseInt(document.getElementById("trade-get-prop").value);
    const giveMoney = Math.max(0, parseInt(document.getElementById("trade-give-money").value) || 0);
    const getMoney = Math.max(0, parseInt(document.getElementById("trade-get-money").value) || 0);

    if (giveMoney > me.money) {
        alert(`${me.name}, non hai abbastanza Sesterzi!`);
        return;
    }
    if (getMoney > partner.money) {
        alert(`${partner.name} non ha abbastanza Sesterzi!`);
        return;
    }
    if (givePropIdx === -1 && getPropIdx === -1 && giveMoney === 0 && getMoney === 0) {
        alert("Seleziona almeno una proprietà o una somma di Sesterzi.");
        return;
    }

    const giveText = (givePropIdx !== -1 ? tiles.at(givePropIdx).name : "") + (giveMoney > 0 ? ` + ${giveMoney} HS` : "");
    const getText = (getPropIdx !== -1 ? tiles.at(getPropIdx).name : "") + (getMoney > 0 ? ` + ${getMoney} HS` : "");

    const accepted = confirm(`${partner.name}, accetti lo scambio proposto da ${me.name}?\n\nRicevi: ${giveText || "Nulla"}\nCedi: ${getText || "Nulla"}`);
    if (!accepted) {
        addLog(`\u274C ${partner.name} ha rifiutato lo scambio di ${me.name}.`);
        closeTradeModal();
        return;
    }

    // Trasferimento Sesterzi
    me.money = me.money - giveMoney + getMoney;
    partner.money = partner.money - getMoney + giveMoney;

    // Trasferimento Proprietà
    if (givePropIdx !== -1) tiles.at(givePropIdx).owner = partner.id;
    if (getPropIdx !== -1) tiles.at(getPropIdx).owner = me.id;

    addLog(`\u{1F91D} Accordo concluso tra ${me.name} e ${partner.name}!`);
    checkBuildButton(me, tiles.at(me.pos));
    closeTradeModal();
    updateUI();
    if (typeof sendGameState === "function") sendGameState();
}
