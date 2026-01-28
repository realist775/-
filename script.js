/**
 * WoodCost Pro - SaaS Edition (Final, Stabilized)
 * Consolidated Logic for Sections A, B, C, D
 * Robust Error Handling & Initialization
 */

const App = {
    // --- 1. Global State ---
    state: {
        wood: { T: 0, W: 0, L: 0 }, // Section A wood dims shared with B
        calcMode: 'total', // 'total' | 'unit' (Section A)
        bomMode: 'simple', // 'simple' | 'precision' (Section B)
        deck: { // Section D
            unit: 'pyung',
            joistSpace: 400
        }
    },

    // --- 2. Shared UI Cache ---
    ui: {},

    // --- 3. Entry Point ---
    init() {
        console.log("WoodCost Pro: Initializing safe mode...");

        // Global Helpers
        this.cacheGlobalDOM();
        this.bindGlobalEvents();

        // Section Inits (Isolated)
        this.safeInit('Section A', () => this.initSectionA());
        this.safeInit('Section B', () => this.initSectionB());
        this.safeInit('Section C', () => this.initSectionC());
        this.safeInit('Section D', () => this.initSectionD());

        // Initial Calculation
        setTimeout(() => this.recalcAll(), 100);
    },

    safeInit(name, fn) {
        try {
            fn();
            console.log(`✅ ${name} Initialized`);
        } catch (e) {
            console.error(`❌ ${name} Init Failed:`, e);
        }
    },

    // --- 4. Global DOM & Events ---
    cacheGlobalDOM() {
        this.ui.themeToggle = document.getElementById('themeToggle');
        this.ui.btnSave = document.getElementById('btnSave');
        this.ui.btnLoad = document.getElementById('btnLoad');
        this.ui.btnPrint = document.getElementById('btnPrint');
    },

    bindGlobalEvents() {
        // Theme
        if (this.ui.themeToggle) {
            this.ui.themeToggle.addEventListener('click', () => {
                document.body.classList.toggle('dark-mode');
                const isDark = document.body.classList.contains('dark-mode');
                this.ui.themeToggle.querySelector('.icon').innerText = isDark ? '☀️' : '🌙';
                localStorage.setItem('theme', isDark ? 'dark' : 'light');
            });
            // Load saved theme
            if (localStorage.getItem('theme') === 'dark') {
                document.body.classList.add('dark-mode');
                this.ui.themeToggle.querySelector('.icon').innerText = '☀️';
            }
        }

        // Action Buttons
        if (this.ui.btnSave) this.ui.btnSave.addEventListener('click', () => alert('데이터가 저장되었습니다. (Local Storage Impl Pending)'));
        if (this.ui.btnLoad) this.ui.btnLoad.addEventListener('click', () => alert('데이터를 불러왔습니다.'));
        if (this.ui.btnPrint) this.ui.btnPrint.addEventListener('click', () => window.print());
    },

    // --- 5. Section A Logic (Wood & Price) ---
    initSectionA() {
        // Cache Inputs
        const ids = ['woodThickness', 'woodWidth', 'woodLength', 'woodPrice', 'unitPriceSaisu', 'cutsInput',
            'kerfSlider', 'wasteSelect', 'btnModeTotal', 'btnModeUnit', 'groupTotalPrice', 'groupUnitPrice'];

        ids.forEach(id => {
            this.ui[id] = document.getElementById(id);
            if (!this.ui[id]) console.warn(`Missing Section A ID: ${id}`);
        });

        // Event Binding
        const recap = () => this.recalcAll();
        const inputs = ['woodThickness', 'woodWidth', 'woodLength', 'woodPrice', 'unitPriceSaisu', 'cutsInput'];
        inputs.forEach(k => {
            if (this.ui[k]) {
                this.ui[k].addEventListener('input', recap);
                this.ui[k].addEventListener('click', recap); // Ensure update on click
            }
        });

        // Specifics
        if (this.ui.kerfSlider) {
            this.ui.kerfSlider.addEventListener('input', (e) => {
                const d = document.getElementById('kerfDisplay');
                if (d) d.innerText = e.target.value + 'mm';
                recap();
            });
        }
        if (this.ui.wasteSelect) this.ui.wasteSelect.addEventListener('change', recap);

        // Radio (Unit Base)
        document.querySelectorAll('input[name="unitBase"]').forEach(r => r.addEventListener('change', recap));

        // Mode Toggles
        if (this.ui.btnModeTotal) this.ui.btnModeTotal.addEventListener('click', () => this.setModeA('total'));
        if (this.ui.btnModeUnit) this.ui.btnModeUnit.addEventListener('click', () => this.setModeA('unit'));
    },

    setModeA(mode) {
        this.state.calcMode = mode;
        const u = this.ui;

        if (mode === 'total') {
            // UI Toggle
            u.btnModeTotal.classList.add('active');
            u.btnModeUnit.classList.remove('active');

            // Total Group Active
            u.groupTotalPrice.classList.remove('disabled');
            u.groupTotalPrice.classList.add('highlight');
            u.woodPrice.disabled = false;
            u.woodPrice.readOnly = false;
            // Lock icon handling
            const lock = u.woodPrice.parentElement.querySelector('.lock-icon');
            if (lock) lock.classList.add('hidden');

            // Unit Group Disabled
            u.groupUnitPrice.classList.add('disabled');
            u.groupUnitPrice.classList.remove('highlight');
            u.unitPriceSaisu.readOnly = true;
            u.unitPriceSaisu.disabled = true; // Block interaction
            u.unitPriceSaisu.classList.remove('editable', 'force-editable');

        } else {
            // UI Toggle
            u.btnModeUnit.classList.add('active');
            u.btnModeTotal.classList.remove('active');

            // Total Group Disabled
            u.groupTotalPrice.classList.add('disabled');
            u.groupTotalPrice.classList.remove('highlight');
            u.woodPrice.disabled = true; // Should display value but be blocked? usually disabled inputs show value.
            const lock = u.woodPrice.parentElement.querySelector('.lock-icon');
            if (lock) lock.classList.remove('hidden');

            // Unit Group Active (Urgent Fix)
            u.groupUnitPrice.classList.remove('disabled');
            u.groupUnitPrice.classList.add('highlight');

            // Force Editability
            const input = u.unitPriceSaisu;
            input.readOnly = false;
            input.disabled = false;
            input.classList.add('editable', 'force-editable');

            // Auto Focus
            if (input.value === '0') input.value = '';
            setTimeout(() => {
                input.focus();
                input.select();
            }, 50);
        }
        this.recalcAll();
    },

    calcA() {
        const u = this.ui;
        // 1. Parsing
        const T = this.num(u.woodThickness.value);
        const W = this.num(u.woodWidth.value);
        const L = this.num(u.woodLength.value);

        // Sync State for B
        this.state.wood = { T, W, L };

        const kerf = parseFloat(u.kerfSlider?.value || 3);
        const cuts = this.num(u.cutsInput.value);
        const waste = this.num(u.wasteSelect.value);

        // 2. Saisu Stats
        const baseSaisu = (T * W * L * 300) / 1000000000;

        const cutLoss = cuts * kerf;
        let effLen = L - cutLoss;
        if (effLen < 0) effLen = 0;

        // Waste Factor
        const wasteFactor = 1 - (waste / 100);

        let effSaisu = 0;
        if (L > 0) effSaisu = baseSaisu * (effLen / L) * wasteFactor;

        // 3. Price Logic (Bidirectional)
        let priceTotal = 0;
        let unitPriceBase = 0;
        let unitPriceEff = 0;

        const isBaseStd = document.querySelector('input[name="unitBase"]:checked')?.value === 'base';

        if (this.state.calcMode === 'total') {
            // Forward: Total Price -> Unit Price
            priceTotal = this.num(u.woodPrice.value);

            if (baseSaisu > 0) unitPriceBase = priceTotal / baseSaisu;
            if (effSaisu > 0) unitPriceEff = priceTotal / effSaisu;

            // Display Unit Price (Approx)
            const displayVal = isBaseStd ? unitPriceBase : unitPriceEff;
            if (u.unitPriceSaisu) u.unitPriceSaisu.value = Math.round(displayVal);

        } else {
            // Reverse: Unit Price -> Total Price
            // We use the input directly
            const inputVal = this.num(u.unitPriceSaisu.value);

            if (inputVal > 0) {
                if (isBaseStd) {
                    unitPriceBase = inputVal;
                    // Derived Total
                    priceTotal = unitPriceBase * baseSaisu;
                    // Derived Eff
                    if (effSaisu > 0) unitPriceEff = priceTotal / effSaisu;
                } else {
                    unitPriceEff = inputVal;
                    // Derived Total
                    priceTotal = unitPriceEff * effSaisu;
                    // Derived Base
                    if (baseSaisu > 0) unitPriceBase = priceTotal / baseSaisu;
                }
            }
            // Update Total Price (Display)
            if (u.woodPrice) u.woodPrice.value = Math.round(priceTotal);
        }

        // 4. Update Analysis UI
        this.setText('valBaseSaisu', baseSaisu.toFixed(3));
        this.setText('valEffSaisu', effSaisu.toFixed(3));
        this.setText('valLossLen', Math.round(cutLoss));
        this.setText('valEffLen', Math.round(effLen));

        this.setText('valBaseUnitPrice', (baseSaisu > 0 && priceTotal > 0) ? this.fmt(Math.round(unitPriceBase)) : '—');
        this.setText('valEffUnitPrice', (effSaisu > 0 && priceTotal > 0) ? this.fmt(Math.round(unitPriceEff)) : '—');

        // Warning
        const warn = document.getElementById('calcWarning');
        if (warn) {
            if (L > 0 && effLen <= 0) warn.classList.remove('hidden');
            else warn.classList.add('hidden');
        }

        return { priceTotal, unitPriceEff };
    },

    // --- 6. Section B Logic (BOM) ---
    initSectionB() {
        this.ui.partsTable = document.getElementById('partsTable')?.querySelector('tbody');
        this.ui.addPartBtn = document.getElementById('addPartBtn');
        this.ui.emptyState = document.getElementById('emptyState');
        this.ui.btnBomSimple = document.getElementById('btnBomSimple');
        this.ui.btnBomPrecision = document.getElementById('btnBomPrecision');
        this.ui.valProductTotalLen = document.getElementById('valProductTotalLen');
        this.ui.valProductWoodCost = document.getElementById('valProductWoodCost');
        this.ui.valAppliedUnitPrice = document.getElementById('valAppliedUnitPrice');

        // Mode Toggles
        if (this.ui.btnBomSimple) this.ui.btnBomSimple.addEventListener('click', () => this.setModeB('simple'));
        if (this.ui.btnBomPrecision) this.ui.btnBomPrecision.addEventListener('click', () => this.setModeB('precision'));

        // Add
        if (this.ui.addPartBtn) this.ui.addPartBtn.addEventListener('click', () => this.addBOMRow());

        // Event Delegation for Table
        if (this.ui.partsTable) {
            this.ui.partsTable.addEventListener('input', () => this.recalcAll());
            this.ui.partsTable.addEventListener('click', (e) => {
                if (e.target.classList.contains('del-row')) {
                    e.target.closest('tr').remove();
                    this.checkBOMEmpty();
                    this.recalcAll();
                }
            });
        }
    },

    setModeB(mode) {
        this.state.bomMode = mode;
        if (mode === 'simple') {
            document.body.classList.remove('mode-precision');
            this.ui.btnBomSimple.classList.add('active');
            this.ui.btnBomPrecision.classList.remove('active');
        } else {
            document.body.classList.add('mode-precision');
            this.ui.btnBomSimple.classList.remove('active');
            this.ui.btnBomPrecision.classList.add('active');
        }
        this.recalcAll();
    },

    addBOMRow(data = {}) {
        if (!this.ui.partsTable) return;
        const tr = document.createElement('tr');
        // Include Precision fields (hidden by CSS in simple mode)
        tr.innerHTML = `
            <td><input type="text" class="p-name" placeholder="부품명" value="${data.name || ''}"></td>
            <td>
                <div class="input-col">
                    <input type="text" class="p-len" placeholder="0" value="${data.len || ''}">
                    <!-- Precision Fields -->
                    <div class="precision-box" style="/* Controlled by CSS */">
                       <label>Cuts <input type="number" class="p-cuts" value="${data.cuts || 0}"></label>
                       <label>Kerf <input type="number" class="p-kerf" value="${data.kerf || 3.0}" step="0.5"></label>
                       <label>Waste% <input type="number" class="p-waste" value="${data.waste || 0}"></label>
                    </div>
                </div>
            </td>
            <td><input type="text" class="p-qty" placeholder="0" value="${data.qty || ''}"></td>
            <td class="p-cost">0</td>
            <td><button class="icon-btn del-row" type="button">×</button></td>
        `;
        this.ui.partsTable.appendChild(tr);
        this.checkBOMEmpty();
    },

    checkBOMEmpty() {
        if (this.ui.partsTable && this.ui.emptyState) {
            const hasRows = this.ui.partsTable.children.length > 0;
            this.ui.emptyState.style.display = hasRows ? 'none' : 'block';
        }
    },

    calcB(effUnitPrice) {
        let totalLen = 0;
        let totalCost = 0;

        if (!this.ui.partsTable) return 0;
        const rows = Array.from(this.ui.partsTable.querySelectorAll('tr'));

        rows.forEach(tr => {
            const len = this.num(tr.querySelector('.p-len').value);
            const qty = this.num(tr.querySelector('.p-qty').value);

            // Logic Branch
            let requiredLen = len;
            if (this.state.bomMode === 'precision') {
                const cuts = this.num(tr.querySelector('.p-cuts').value);
                const kerf = this.num(tr.querySelector('.p-kerf').value);
                const waste = this.num(tr.querySelector('.p-waste').value);
                requiredLen = (len + (cuts * kerf)) * (1 + (waste / 100));
            }

            // Total Len Sum (Raw sum vs Required sum? Let's show Required Sum)
            totalLen += (requiredLen * qty);

            // Cost Calculation
            // Using Saisu Volume logic
            const { T, W } = this.state.wood;
            const partSaisu = (T * W * requiredLen * 300) / 1000000000;
            const rowCost = Math.round(partSaisu * qty * effUnitPrice);

            tr.querySelector('.p-cost').innerText = this.fmt(rowCost);
            totalCost += rowCost;
        });

        this.setText('valProductTotalLen', this.fmt(Math.round(totalLen)));
        this.setText('valProductWoodCost', this.fmt(totalCost));
        this.setText('valAppliedUnitPrice', this.fmt(Math.round(effUnitPrice)));

        return totalCost;
    },

    // --- 7. Section C Logic (Manufacturing) ---
    initSectionC() {
        const ids = ['procTime', 'procRate', 'drillCount', 'drillRate', 'treatRate', 'checkTreat',
            'nonslipRate', 'checkNonslip', 'laborCount', 'laborTime', 'laborRate',
            'overheadCost', 'packMat', 'packShip'];
        // Cache & Bind
        const recap = () => this.recalcAll();
        ids.forEach(id => {
            this.ui[id] = document.getElementById(id);
            if (this.ui[id]) {
                this.ui[id].addEventListener('input', recap);
                if (this.ui[id].type === 'checkbox') this.ui[id].addEventListener('change', recap);
            }
        });
    },

    calcC(woodCost) {
        const u = this.ui;
        // Safety check
        if (!u.procTime) return;

        // 1. Processing
        const proc = this.num(u.procTime.value) * this.num(u.procRate.value);
        this.setText('sumProc', this.fmt(proc));

        // 2. Drill
        const drill = this.num(u.drillCount.value) * this.num(u.drillRate.value);
        this.setText('sumDrill', this.fmt(drill));

        // 3. Treatments
        const treat = u.checkTreat.checked ? this.num(u.treatRate.value) : 0;
        this.setText('sumTreat', this.fmt(treat));

        const nonslip = u.checkNonslip.checked ? this.num(u.nonslipRate.value) : 0;
        this.setText('sumNonslip', this.fmt(nonslip));

        // 4. Labor
        const labor = this.num(u.laborCount.value)
            * (this.num(u.laborTime.value) / 60)
            * this.num(u.laborRate.value);
        this.setText('sumLabor', this.fmt(Math.round(labor)));

        // 5. Overhead & Pack
        const overhead = this.num(u.overheadCost.value);
        this.setText('sumOverhead', this.fmt(overhead));

        const pack = this.num(u.packMat.value) + this.num(u.packShip.value);
        this.setText('sumPack', this.fmt(pack));

        // Total
        const subAcc = proc + drill + treat + nonslip;
        const total = woodCost + subAcc + labor + overhead + pack;

        this.setText('finalTotalCost', this.fmt(Math.round(total)));

        // Summary Bar Update
        this.setText('resWood', this.fmt(Math.round(woodCost)));
        this.setText('resProc', this.fmt(Math.round(subAcc)));
        this.setText('resLabor', this.fmt(Math.round(labor)));
        this.setText('resEtc', this.fmt(Math.round(overhead + pack)));

        // Bars
        const barWood = document.querySelector('.bar-fill.wood');
        const barProc = document.querySelector('.bar-fill.proc');
        const barLab = document.querySelector('.bar-fill.labor');
        const barEtc = document.querySelector('.bar-fill.etc');

        if (total > 0 && barWood) {
            barWood.style.width = (woodCost / total * 100) + '%';
            barProc.style.width = (subAcc / total * 100) + '%';
            barLab.style.width = (labor / total * 100) + '%';
            barEtc.style.width = ((overhead + pack) / total * 100) + '%';
        }
    },

    // --- 8. Section D Logic (Deck) ---
    initSectionD() {
        const ids = ['deckArea', 'deckSpec', 'deckWidthVal', 'deckLoss', 'priceDeck',
            'priceClipMid', 'priceClipStart', 'priceFoam', 'priceScrew',
            'btnAreaPyung', 'btnAreaM2'];
        const recap = () => this.recalcAll();

        ids.forEach(id => {
            this.ui[id] = document.getElementById(id);
            if (this.ui[id]) {
                this.ui[id].addEventListener('input', recap);
                if (id === 'deckSpec') this.ui[id].addEventListener('change', recap);
            }
        });

        // Unit Toggles
        if (this.ui.btnAreaPyung) {
            this.ui.btnAreaPyung.addEventListener('click', () => {
                this.state.deck.unit = 'pyung';
                this.ui.btnAreaPyung.classList.add('active');
                this.ui.btnAreaM2.classList.remove('active');
                this.setText('deckAreaUnit', '평');
                this.recalcAll();
            });
        }
        if (this.ui.btnAreaM2) {
            this.ui.btnAreaM2.addEventListener('click', () => {
                this.state.deck.unit = 'm2';
                this.ui.btnAreaM2.classList.add('active');
                this.ui.btnAreaPyung.classList.remove('active');
                this.setText('deckAreaUnit', 'm²');
                this.recalcAll();
            });
        }

        // Radios for Joist
        document.querySelectorAll('input[name="joistSpace"]').forEach(r => {
            r.addEventListener('change', (e) => {
                this.state.deck.joistSpace = parseInt(e.target.value);
                this.recalcAll();
            });
        });
    },

    calcD() {
        const u = this.ui;
        // Safety
        if (!u.deckArea) return;

        // 1. Area Conv
        const inputArea = this.num(u.deckArea.value);
        let areaM2 = 0;
        if (this.state.deck.unit === 'pyung') {
            areaM2 = inputArea * 3.3058;
            this.setText('deckAreaM2Display', `(약 ${areaM2.toFixed(2)} m²)`);
        } else {
            areaM2 = inputArea;
            this.setText('deckAreaM2Display', `(약 ${(areaM2 / 3.3058).toFixed(2)} 평)`);
        }
        if (areaM2 <= 0) return;

        // 2. Deck Count
        // Spec e.g. "25|150|2400"
        const spec = (u.deckSpec.value || "21|140|3600").split('|').map(Number);
        const [dT, dW, dL] = spec; // mm

        const effW_m = (dW + 5) / 1000; // Gap 5mm
        const dL_m = dL / 1000;
        const unitArea = dL_m * effW_m; // m2 per deck

        const loss = this.num(u.deckLoss?.value) / 100;
        if (document.getElementById('deckLossDisplay')) {
            document.getElementById('deckLossDisplay').innerText = u.deckLoss.value + '%';
        }

        const rawCount = areaM2 / unitArea;
        const reqCount = Math.ceil(rawCount * (1 + loss));
        const minCount = Math.ceil(rawCount);
        const safeCount = Math.ceil(rawCount * (1 + loss + 0.03));

        this.setText('resDeckQty', this.fmt(reqCount));
        this.setText('resDeckMin', this.fmt(minCount));
        this.setText('resDeckSafe', this.fmt(safeCount));

        // 3. Joist
        let widthM = this.num(u.deckWidthVal.value);
        if (widthM === 0) widthM = Math.sqrt(areaM2); // Auto calc from square
        this.setText('resWidthRef', widthM.toFixed(1));

        const spaceM = this.state.deck.joistSpace / 1000;
        const joistCount = Math.ceil(widthM / spaceM) + 1;
        this.setText('resJoistCount', joistCount);

        // 4. Accessories
        const is300 = this.state.deck.joistSpace === 300;
        const midRate = is300 ? 9 : 7;
        const midClip = reqCount * midRate;

        const startRaw = joistCount * 2;
        const startMax = Math.ceil(midClip * 0.15);
        const startClip = Math.min(Math.max(startRaw, 2), Math.max(startMax, 2));

        const foam = Math.ceil(reqCount * 0.5);
        const screwBox = Math.ceil((midClip + startClip) / 500);

        this.setText('resClipMid', this.fmt(midClip));
        this.setText('resClipStart', this.fmt(startClip));
        this.setText('resFoam', this.fmt(foam));
        this.setText('resScrew', this.fmt(screwBox));

        // 5. Cost
        const costDeck = reqCount * this.num(u.priceDeck.value);
        const costAcc = (midClip * this.num(u.priceClipMid.value))
            + (startClip * this.num(u.priceClipStart.value))
            + (foam * this.num(u.priceFoam.value))
            + (screwBox * this.num(u.priceScrew.value));

        const supply = costDeck + costAcc;
        const vat = supply * 0.1;
        const total = supply + vat;

        this.setText('costDeck', this.fmt(costDeck));
        this.setText('costAcc', this.fmt(costAcc));
        this.setText('costSupply', this.fmt(supply));
        this.setText('costVat', this.fmt(vat));
        this.setText('costTotal', this.fmt(Math.round(total)));
    },

    // --- 9. Core Loop ---
    recalcAll() {
        // Validation check for infinite loop?
        // Just standard flow
        const { unitPriceEff } = this.calcA();      // A -> Price

        if (!unitPriceEff) {
            // console.warn("Recalc: Unit Price is 0 or undefined");
        }

        const totalWoodCost = this.calcB(unitPriceEff); // Price -> B Cost
        this.calcC(totalWoodCost);                  // B Cost -> C Total
        this.calcD();                               // Independent Ind
    },

    // --- 10. Utilities ---
    num(val) {
        if (!val) return 0;
        if (typeof val === 'number') return val;
        // Remove commas and cast
        const clean = String(val).replace(/,/g, '').trim();
        const n = parseFloat(clean);
        return isNaN(n) ? 0 : n;
    },
    fmt(n) {
        if (n === undefined || n === null || isNaN(n)) return '0';
        return n.toLocaleString('ko-KR');
    },
    setText(id, txt) {
        const el = document.getElementById(id);
        if (el) el.innerText = txt;
    }
};

// Global Init
document.addEventListener('DOMContentLoaded', () => {
    App.init();
});
