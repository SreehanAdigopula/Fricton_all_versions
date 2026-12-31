const stages = {
    baby: { size: 0.83, head: 1.08, body: 0.76 },
    teen: { size: 0.93, head: 1, body: 0.92 },
    adult: { size: 1, head: 0.94, body: 1 },
    evolved: { size: 1.01, head: 0.94, body: 1.02 },
    full: { size: 1.02, head: 0.92, body: 1.03 }
};

const palettes = {
    dragon: ["#ffd5b8", "#ff9766", "#fff2df"],
    dog: ["#f3cfaa", "#ba8156", "#fff2df"],
    cat: ["#ffe4a3", "#f3a952", "#fff6dc"],
    chicken: ["#fff0a8", "#ff7858", "#fff9df"],
    phoenix: ["#ffc397", "#ed7259", "#ffe69e"],
    owl: ["#dbc8b5", "#a6846c", "#fff5df"],
    fox: ["#ffb773", "#e88254", "#fff1d8"],
    wolf: ["#dce4f1", "#9aaac0", "#f7f8ff"],
    bunny: ["#f9e2e8", "#efabc0", "#fff6f8"],
    turtle: ["#dff2c6", "#94b975", "#f4fadf"],
    griffin: ["#f8d590", "#bd7b52", "#fff3d5"],
    panda: ["#fffcf0", "#494555", "#fff5d8"],
    capybara: ["#e6af79", "#ac734e", "#fff1d0"],
    axolotl: ["#ffcedd", "#ed88ad", "#fff2f7"]
};

// Each animal keeps its silhouette and gets its own new palette at both milestones.
const advancedLooks = {
    dragon: {
        evolved: ["#81d7c8", "#347c9b", "#e0fff1"],
        full: ["#aeb9ff", "#6a52ae", "#f0eaff"],
        mantle: "#613eb0",
        emblem: "M-1 -6 L-5 1 H0 L-1 6 L5 -2 H1Z"
    },
    dog: {
        evolved: ["#aed5e9", "#658bb9", "#f0f9ff"],
        full: ["#e9b985", "#9c5e46", "#fff0cf"],
        mantle: "#b74150",
        emblem: "M-5 -1 Q-5 -4 -2 -4 L2 0 Q6 -2 5 2 Q5 5 2 4 L-2 1 Q-6 3 -5 -1Z"
    },
    cat: {
        evolved: ["#c3acee", "#875ac3", "#f8ebff"],
        full: ["#dfc9ff", "#b24f86", "#fff0fa"],
        mantle: "#863870",
        emblem: "M0 -6 Q1 -1 6 0 Q1 1 0 6 Q-1 1 -6 0 Q-1 -1 0 -6Z"
    },
    chicken: {
        evolved: ["#aee4b5", "#d37a56", "#fff6dc"],
        full: ["#fff0ca", "#f18b51", "#fffdf1"],
        mantle: "#a43b55",
        emblem: "M0 5 Q-6 2 -5 -2 Q-4 -5 0 -2 Q4 -5 5 -2 Q6 2 0 5Z"
    },
    phoenix: {
        evolved: ["#9edbef", "#4d77c3", "#e2fbff"],
        full: ["#ffd075", "#e85d53", "#fff4c5"],
        mantle: "#bb385d",
        emblem: "M0 -7 Q0 -3 4 -1 Q7 5 0 6 Q-7 6 -4 0 Q-2 -2 -2 -4 Q-1 -3 0 -2Z"
    },
    owl: {
        evolved: ["#b3b3eb", "#6862a8", "#f4efff"],
        full: ["#e4c4a4", "#9d6d75", "#fff2d9"],
        mantle: "#49458a",
        emblem: "M2 -6 Q-2 -1 5 3 Q1 8 -3 4 Q-7 0 -3 -4 Q-1 -6 2 -6Z"
    },
    fox: {
        evolved: ["#93c7ec", "#597cc1", "#eff8ff"],
        full: ["#f6a470", "#bd5254", "#fff1d7"],
        mantle: "#417c69",
        emblem: "M-5 4 Q-6 -5 5 -6 Q6 3 -5 4Z M-4 5 L2 -2"
    },
    wolf: {
        evolved: ["#98d5cb", "#518b8c", "#ecfff8"],
        full: ["#abb9e0", "#556898", "#edf4ff"],
        mantle: "#334878",
        emblem: "M-7 4 L-2 -4 L1 0 L4 -5 L7 4Z"
    },
    bunny: {
        evolved: ["#bed9fb", "#747ebc", "#f3f8ff"],
        full: ["#ffc1d9", "#b557a8", "#fff2fc"],
        mantle: "#6652aa",
        emblem: "M0 5 Q-7 1 -5 -2 Q-3 -5 0 -2 Q3 -5 5 -2 Q7 1 0 5Z"
    },
    turtle: {
        evolved: ["#8bd5c5", "#367991", "#e8fff8"],
        full: ["#cde490", "#528c75", "#fbffd4"],
        mantle: "#247273",
        emblem: "M0 -6 L5 -3 V3 L0 6 L-5 3 V-3Z"
    },
    griffin: { evolved: ["#e1edfc", "#829dd2", "#fff0b4"], full: ["#ffe5a0", "#c57852", "#fff3bd"], mantle: "#874b49", emblem: "M-5 4 L-4 -3 L0 0 L4 -3 L5 4Z" },
    panda: { evolved: ["#f0ffef", "#536e6a", "#fff4d0"], full: ["#fff8e8", "#535177", "#fff3bf"], mantle: "#4f637e", emblem: "M-2 6 L2 -6 M0 -2 Q-5 -6 -5 -2 Q-5 1 0 -2 M0 2 Q5 -1 6 1 Q5 5 0 2" },
    capybara: { evolved: ["#d4c0e9", "#8c749e", "#fff4da"], full: ["#f2ba88", "#ad6651", "#fff4cc"], mantle: "#946168", emblem: "M0 6 Q-5 3 -4 -1 Q-3 -4 0 -6 Q3 -4 4 -1 Q5 3 0 6Z" },
    axolotl: { evolved: ["#b5e5ed", "#679ad1", "#f0fdff"], full: ["#ffd6ec", "#c478b7", "#fff0fd"], mantle: "#9061a6", emblem: "M-5 1 Q-2 -5 1 0 Q4 4 6 -1 M-5 4 Q-2 -1 1 3 Q4 6 6 2" }
};

export const PET_STRESS_DISTRACTIONS = 9;
export const PET_STRESS_FAILURES = 4;

export const PET_EVOLUTION_GOALS = [
    { level: 4, sessions: 10, days: 5 },
    { level: 5, sessions: 20, days: 10 }
];

export function petStage(level) {
    return ["baby", "teen", "adult", "evolved", "full"][level - 1] ?? "baby";
}

const ink = "#2d2d2d";
const shape = (path, color = "none") => `<path d="${path}" fill="${color}"/>`;
const oval = (x, y, rx, ry, color) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${color}"/>`;
const dot = (x, y, r, color = ink) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}" stroke="none"/>`;
const group = (content, transform) => `<g transform="${transform}">${content}</g>`;

function eyes(left, right, y, sad, happy) {
    if (happy) return happyEye(left, y) + happyEye(right, y);
    return sad
        ? shape(`M${left - 4} ${y + 2} q4 -4 8 0 M${right - 4} ${y + 2} q4 -4 8 0`)
        : dot(left, y, 3.5) + dot(right, y, 3.5);
}

function happyEye(x, y) {
    return shape(`M${x - 5} ${y + 1} q5 -8 10 0`);
}

function mouth(x, y, sad, happy) {
    if (happy) return shape(`M${x - 7} ${y - 1} Q${x} ${y + 4} ${x + 7} ${y - 1} Q${x + 4} ${y + 10} ${x} ${y + 8} Q${x - 4} ${y + 9} ${x - 7} ${y - 1}Z`, "#a83e61");
    return shape(sad ? `M${x - 5} ${y + 3} q5 -6 10 0` : `M${x - 5} ${y} q5 6 10 0`);
}

function clasp(pet, x, y) {
    return group(oval(0, 0, 9, 9, "#fff0b5") + shape(advancedLooks[pet].emblem, "#a86a38"), `translate(${x} ${y})`);
}

function mantle(pet, shoulderPath, trimPath, x, y) {
    return shape(shoulderPath, advancedLooks[pet].mantle)
        + `<path d="${trimPath}" fill="none" stroke="#ffd879" stroke-width="2.6"/>`
        + clasp(pet, x, y);
}

const mammalEars = {
    dog: "M61 52 C47 33 30 52 32 75 C33 86 42 88 48 77 L61 52 M96 51 C108 36 126 48 128 72 C129 84 120 91 113 79 L96 51",
    cat: "M46 62 L44 28 Q45 24 50 28 L75 49 M90 50 L116 28 Q119 25 120 33 L117 63",
    fox: "M46 63 L44 20 Q47 16 52 24 L74 49 M91 49 L114 20 Q119 16 121 25 L118 63",
    wolf: "M47 63 L50 25 Q52 20 57 26 L77 48 M89 49 L113 25 Q119 22 119 30 L116 63",
    bunny: "M56 55 C43 39 40 14 51 11 C62 8 68 24 68 48 M89 49 C89 23 99 10 109 15 C118 20 111 42 103 54"
};

const mammalFaces = {
    dog: "M49 60 C60 45 102 42 115 61 C124 71 119 93 105 100 C93 107 67 107 53 97 C42 87 41 72 49 60Z",
    cat: "M47 57 Q78 39 113 55 Q125 65 121 81 Q116 105 82 106 Q48 106 40 86 Q34 69 47 57Z",
    fox: "M47 51 Q82 39 116 54 Q125 69 117 86 L126 87 Q112 95 101 95 Q95 106 82 107 Q69 105 61 96 Q44 94 36 86 L47 84 Q40 66 47 51Z",
    wolf: "M48 54 Q82 38 116 56 Q122 70 117 80 L126 84 L116 90 L122 92 Q103 101 99 101 Q88 113 79 109 Q65 108 61 99 L41 93 L47 90 L37 84 L45 79 Q40 66 48 54Z",
    bunny: "M50 59 Q65 43 82 47 Q111 45 119 65 Q130 92 104 101 Q84 114 57 102 Q34 91 43 72Z"
};

function mammal(pet, colors, stage, sad) {
    const [base, accent, pale] = colors;
    const baby = stage === stages.baby;
    const adult = [stages.adult, stages.evolved, stages.full].includes(stage);
    const full = stage === stages.full;
    const happy = full && !sad;
    const canid = pet === "dog" || pet === "fox" || pet === "wolf";
    let tail = "";
    if (pet === "bunny") {
        tail = oval(43, 117, 13, 11, pale);
    } else if (pet === "cat") {
        tail = shape("M104 126 Q143 131 144 103 Q145 89 135 88 Q128 88 130 97 Q140 117 111 114Z", accent);
    } else if (pet === "dog") {
        tail = shape("M103 125 Q128 122 137 104 Q145 100 145 109 Q140 130 108 133Z", accent);
    } else {
        tail = shape("M100 126 Q127 130 144 101 Q150 105 147 119 Q139 139 104 135Z", base)
            + shape("M134 116 Q140 110 144 101 Q151 107 146 119 Q142 127 138 129 Q137 121 134 116Z", pale);
    }

    const teen = stage === stages.teen;
    const torso = baby ? "M47 124 Q49 105 66 102 Q97 92 113 114 Q124 135 102 138 L61 138 Q46 138 47 124Z"
        : teen ? "M52 125 Q51 105 65 95 Q85 82 103 97 Q116 110 117 129 Q116 138 102 137 L62 137 Q52 136 52 125Z"
            : "M52 121 C52 100 63 88 82 89 C103 87 114 103 116 121 Q121 133 108 136 L59 136 Q48 135 52 121Z";
    const body = tail + shape(torso, base)
        + (baby ? "" : shape("M68 105 Q83 98 98 106 Q103 127 83 131 Q66 130 68 105Z", pale))
        + (teen ? shape("M59 117 Q62 109 69 113 Q75 119 72 128 Q70 134 63 132 Q57 129 59 117Z", base) : "")
        + shape("M60 130 Q63 121 72 123 Q78 125 78 135 L60 135 M87 135 Q87 123 96 123 Q102 124 106 132 L104 136");

    const innerEar = pet === "bunny"
        ? shape("M56 42 Q47 25 52 20 Q58 20 62 43 M95 44 Q97 24 106 22 Q109 24 101 45", accent)
        : pet === "dog" ? "" : shape("M50 46 L50 33 L62 47 M104 47 L114 33 L113 47", accent);
    let markings = "";
    if (pet === "cat") {
        markings = shape(adult ? "M62 51 l5 10 M78 47 l3 14 M95 48 l-3 12 M51 73 l-10 -3 M117 73 l10 -3" : "M73 49 l4 10 M88 49 l-2 9");
    } else if (pet === "fox" || pet === "wolf") {
        markings = shape("M47 80 Q62 73 78 89 Q83 93 89 87 Q104 73 118 80 Q112 94 99 96 Q89 109 81 106 Q69 103 64 96 Q51 94 47 80Z", pale);
    }

    const head = shape(mammalEars[pet], pet === "dog" ? accent : base) + innerEar
        + shape(mammalFaces[pet], base) + markings
        + (pet === "dog" ? oval(82, 86, adult ? 17 : 14, 11, pale) : "")
        + (happy ? oval(54, 84, 5, 2.5, "#f28594") + oval(109, 84, 5, 2.5, "#f28594") : "")
        + eyes(63, 101, 72, sad, happy)
        + (canid ? shape("M76 84 Q81 80 88 83 Q89 88 82 90 Q77 88 76 84Z", ink) : dot(82, 83, 3))
        + mouth(82, 92, sad, happy)
        + (pet === "cat" ? shape("M37 81 l15 4 M37 90 l14 -1 M112 85 l15 -4 M113 89 l15 2") : "");

    const outfit = full ? mantle(pet, "M57 99 Q69 94 82 105 Q96 94 108 99 L117 121 Q98 128 82 116 Q64 128 48 121Z",
        "M52 119 Q67 122 82 112 Q99 123 113 119", 82, 114) : "";
    return group(body + outfit, `translate(82 135) scale(${stage.body} 1) translate(-82 -135)`)
        + group(head, `translate(82 ${sad ? 78 : baby ? 80 : 74}) rotate(${sad ? -9 : teen ? 7 : 0}) scale(${stage.head}) translate(-82 -74)`);
}

function bird(pet, colors, stage, sad) {
    const [base, accent, pale] = colors;
    const baby = stage === stages.baby;
    const adult = [stages.adult, stages.evolved, stages.full].includes(stage);
    const full = stage === stages.full;
    const happy = full && !sad;
    const owl = pet === "owl";
    const phoenix = pet === "phoenix";
    const plumes = phoenix
        ? shape(adult
            ? "M95 113 Q132 109 143 74 Q149 102 131 125 Q146 120 151 108 Q144 136 112 136 L94 130Z"
            : "M101 112 Q127 106 137 90 Q140 117 120 128 L104 128Z", accent)
        : owl ? "" : shape("M102 103 Q122 89 133 96 Q131 106 121 108 Q135 108 131 114 Q123 121 110 121Z", pale);
    const wing = full
        ? shape(phoenix
            ? "M63 100 Q33 116 19 95 Q11 86 8 71 Q17 77 24 78 Q11 61 10 43 Q23 58 37 65 Q23 45 24 25 Q37 46 56 59 Q74 73 67 91Z"
            : "M62 102 Q40 109 23 98 Q14 90 10 80 Q20 85 25 83 Q12 71 10 60 Q21 65 29 66 Q17 52 18 40 Q37 52 52 57 Q73 65 69 91Z", accent)
            + shape("M61 94 Q41 94 29 78 Q43 84 48 82 Q34 70 31 58 Q47 70 57 73 Q66 78 66 86Z", pale)
        : "";
    const wings = wing + (full ? group(wing, "translate(160 0) scale(-1 1)") : "");
    const body = wings + plumes + shape("M51 117 C44 101 52 82 68 78 Q89 69 110 89 Q126 104 116 122 Q101 140 74 134 Q56 130 51 117Z", base)
        + shape(baby ? "M88 108 Q98 102 105 109 Q104 118 93 120Z"
            : adult ? "M86 98 C97 92 111 98 110 109 Q104 121 88 123 Q83 120 93 110 Q84 113 82 108Z"
                : "M82 101 Q100 92 115 99 Q108 116 88 120 Q91 113 84 113Z", phoenix ? accent : pale)
        + (adult ? shape("M100 103 q-4 9 -10 11") : "")
        + shape("M68 132 l-2 8 m-7 1 7 -3 8 3 M87 135 l0 5 m-7 2 7 -3 8 3", "none");
    let crest = "";
    if (owl && adult) {
        crest = shape("M48 63 L44 36 Q56 39 62 51 M101 51 Q107 39 118 36 L114 66", accent);
    } else if (phoenix && !baby) {
        crest = shape(adult ? "M49 56 Q42 34 62 20 Q59 33 70 39 Q81 17 93 17 Q83 32 88 40 Q104 30 113 34 L104 55Z" : "M50 58 Q43 39 61 27 Q62 38 71 44 Q81 33 94 31 L95 55Z", accent);
    } else if (pet === "chicken") {
        crest = shape(baby
            ? "M56 54 Q65 39 74 51"
            : "M52 56 Q47 41 56 40 Q55 26 65 31 Q71 21 76 35 Q85 27 88 43 Q99 41 96 54Z", baby ? base : accent);
    }
    const headBase = shape("M46 65 Q48 46 74 45 Q95 42 109 57 Q120 76 102 91 Q87 101 63 93 Q42 87 46 65Z", base);
    const mask = owl ? shape("M51 66 Q59 50 78 61 Q94 49 110 65 Q112 84 81 96 Q52 86 51 66Z", pale) : "";
    const beak = happy
        ? shape("M67 80 Q78 73 89 80 Q87 93 78 93 Q69 92 67 80Z", "#f7ae56") + shape("M71 83 Q78 87 85 83")
        : oval(78, 82, 8, 5, phoenix ? pale : "#f5a65e") + shape("M72 82 l12 0");
    const cheeks = happy ? oval(56, 83, 4.5, 2.5, "#f38e9b") + oval(100, 83, 4.5, 2.5, "#f38e9b") : "";
    const head = crest + headBase + mask + cheeks + eyes(62, 95, 70, sad, happy) + beak;
    const outfit = full ? mantle(pet, "M55 91 Q66 95 77 101 Q94 96 107 92 L119 110 Q102 124 77 114 Q61 121 50 111Z",
        "M54 109 Q65 116 77 109 Q99 120 114 109", 77, 109) : "";
    return group(body + outfit, `translate(82 141) scale(${stage.body} 1) translate(-82 -141)`)
        + group(head, `translate(79 ${sad ? 76 : baby ? 76 : 70}) rotate(${sad ? -11 : stage === stages.teen ? 6 : 0}) scale(${stage.head}) translate(-79 -70)`);
}

function dragon(colors, stage, sad) {
    const [base, accent, pale] = colors;
    const adult = [stages.adult, stages.evolved, stages.full].includes(stage);
    const full = stage === stages.full;
    const happy = full && !sad;
    const wing = stage === stages.baby
        ? "M100 99 Q117 73 126 75 L123 99 L114 93 L106 110Z"
        : adult
            ? "M96 103 Q114 64 143 53 Q143 70 136 87 Q129 77 123 99 Q117 90 111 112Z"
        : "M98 101 Q116 67 135 64 Q136 76 127 94 Q121 87 114 105 Q108 97 105 109Z";
    const body = shape("M94 122 Q121 135 137 112 L137 104 L148 108 Q143 132 126 138 Q108 143 91 131Z", base)
        + shape(wing, accent)
        + shape("M55 119 C52 103 62 85 79 85 Q101 81 112 107 Q121 132 98 137 L62 135 Q51 132 55 119Z", base)
        + shape("M66 111 Q79 93 90 108 Q101 122 87 133 Q71 137 66 111Z", pale)
        + shape("M58 133 Q67 123 73 134 M91 135 Q100 123 107 132");
    const horns = adult ? "M50 58 Q37 39 45 24 Q51 38 66 44 M87 45 Q102 33 106 22 Q111 44 99 56" : "M50 59 Q41 47 43 36 L63 47 M89 46 L104 33 Q107 46 98 57";
    const head = shape(horns, pale)
        + shape("M46 57 C55 43 82 40 98 53 Q108 62 107 77 Q106 91 93 97 Q84 103 69 96 Q40 97 38 78 Q35 69 46 57Z", base)
        + shape("M39 75 Q50 66 69 76 Q80 83 71 93 Q60 102 47 92 Q35 86 39 75Z", pale)
        + (happy ? oval(91, 80, 5, 3, "#f28594") : "")
        + eyes(58, 89, 66, sad, happy) + dot(49, 80, 2.1) + mouth(58, 88, sad, happy)
        + (adult ? shape("M70 48 l4 9 M80 49 l3 7") : stage === stages.teen ? shape("M71 48 l4 7") : "");
    const outfit = full ? mantle("dragon", "M59 99 Q69 97 79 106 Q93 96 107 99 L117 120 Q101 126 80 117 Q66 126 51 121Z",
        "M56 118 Q69 120 79 112 Q100 122 113 117", 79, 114) : "";
    return group(body + outfit, `translate(82 139) scale(${stage.body} 1) translate(-82 -139)`)
        + group(head, `translate(70 ${sad ? 78 : 73}) rotate(${sad ? -9 : 0}) scale(${stage.head}) translate(-70 -73)`);
}

function turtle(colors, stage, sad) {
    const [base, accent, pale] = colors;
    const full = stage === stages.full;
    const happy = full && !sad;
    const shell = shape(stage === stages.baby ? "M40 111 Q38 86 60 76 Q84 65 110 76 Q129 86 132 106 Q130 124 106 123 L58 122 Q43 121 40 111Z"
        : stage === stages.teen ? "M40 111 Q35 94 51 78 Q67 62 96 65 Q125 68 132 99 Q134 120 106 123 L58 122 Q43 121 40 111Z"
            : "M40 111 Q36 92 54 72 Q73 50 105 63 Q128 71 132 99 Q134 120 106 123 L58 122 Q43 121 40 111Z", accent)
        + shape("M41 107 Q76 115 131 103 L129 115 Q93 127 51 120Z", pale)
        + (stage === stages.baby ? shape("M58 92 Q80 69 107 83") : shape("M60 79 L79 85 L89 68 M79 85 L77 109 M79 85 L105 91 L123 81 M105 91 L110 109"))
        + ([stages.adult, stages.evolved, stages.full].includes(stage) ? shape("M59 80 L50 103 M103 64 L105 91") : "");
    const body = shape("M127 111 L144 119 Q139 125 124 121 M48 113 Q44 128 53 131 L61 131 Q69 128 66 119 M97 119 Q96 134 105 134 L114 133 Q121 130 117 118", base) + shell;
    const head = shape("M60 108 Q55 119 37 116 Q18 116 18 101 Q19 89 34 88 Q54 85 63 99 Q68 103 60 108Z", base)
        + (happy ? happyEye(39, 98) : sad ? shape("M35 101 q5 -4 9 0") : dot(39, 99, 3.4))
        + mouth(29, happy ? 105 : 107, sad, happy);
    const outfit = full ? mantle("turtle", "M49 89 Q66 61 87 64 Q111 60 127 84 L130 102 Q103 112 62 106Z",
        "M57 91 Q70 69 87 72 Q106 69 122 87 M63 101 Q102 106 125 98", 88, 88) : "";
    return group(body + outfit, `translate(87 133) scale(${stage.body} 1) translate(-87 -133)`)
        + group(head, `translate(${sad ? 45 : 40} ${sad ? 108 : 102}) rotate(${sad ? -8 : 0}) scale(${stage.head}) translate(-40 -102)`);
}

function youngPanda([base, accent, pale], stage, sad) {
    const baby = stage === stages.baby;
    const teen = stage === stages.teen;
    const headY = baby ? 79 : teen ? 69 : 66;
    const headWidth = baby ? 40 : teen ? 34 : 37;
    const face = oval(80 - headWidth + 7, headY - 22, baby ? 14 : 11, 12, accent)
        + oval(80 + headWidth - 7, headY - 22, baby ? 14 : 11, 12, accent)
        + oval(80, headY, headWidth, baby ? 29 : 27, base)
        + group(oval(0, 0, baby ? 11 : 9, 12, accent), `translate(64 ${headY + 2}) rotate(24)`)
        + group(oval(0, 0, baby ? 11 : 9, 12, accent), `translate(96 ${headY + 2}) rotate(-24)`)
        + (sad ? `<path d="M61 ${headY + 2} q3 -3 6 0 M93 ${headY + 2} q3 -3 6 0" fill="none" stroke="${pale}" stroke-width="2"/>`
            : dot(64, headY, 2.7, pale) + dot(96, headY, 2.7, pale))
        + dot(80, headY + 9, 3.5) + mouth(80, headY + 14, sad, false);
    const body = baby ? oval(80, 116, 32, 20, base) : teen ? oval(80, 112, 29, 28, base) : oval(80, 111, 40, 28, accent) + oval(80, 117, 27, 20, base);
    const feet = oval(baby ? 53 : 57, 134, baby ? 13 : 12, 7, accent) + oval(baby ? 107 : 103, 134, baby ? 13 : 12, 7, accent);
    const bamboo = teen ? shape("M117 119 L128 78", "none") + shape("M125 90 Q127 77 138 76 Q137 86 125 90Z M122 100 Q112 94 114 85 Q122 89 122 100Z", "#9ac789") : "";
    const paws = oval(baby ? 48 : teen ? 56 : 49, baby ? 113 : teen ? 119 : 108, 10, 10, accent)
        + oval(baby ? 112 : teen ? 114 : 111, baby ? 113 : teen ? 107 : 108, 10, 10, accent);
    const pads = baby ? oval(53, 134, 5, 3, "#eebfc3") + oval(107, 134, 5, 3, "#eebfc3") : "";
    return feet + body + pads + bamboo + paws + group(face, `rotate(${sad ? -6 : teen ? 8 : 0} 80 ${headY})`);
}

function newCompanion(pet, colors, stage, sad) {
    const [base, accent, pale] = colors;
    const full = stage === stages.full;
    const happy = full && !sad;
    const baby = stage === stages.baby;
    const teen = stage === stages.teen;
    if (pet === "panda" && (baby || teen || stage === stages.adult)) return youngPanda(colors, stage, sad);
    const feet = oval(58, 128, 13, 8, accent) + oval(100, 128, 13, 8, accent);
    let body = feet + oval(79, 110, 34, 23, base);
    let head;
    if (pet === "griffin") {
        const wing = shape(baby ? "M60 115 Q41 113 39 94 Q59 95 72 113Z"
            : teen ? "M59 110 Q28 105 21 75 Q49 77 62 98 L78 117Z"
                : "M59 110 Q26 104 16 64 Q34 67 49 84 Q62 94 78 117Z", accent);
        body = wing + group(wing, "translate(160 0) scale(-1 1)") + body;
        head = shape("M46 74 L44 45 L63 54 Q79 43 96 54 L114 42 L114 64 Q127 84 109 97 Q74 113 50 94Z", pale)
            + eyes(62, 96, 73, sad, happy) + shape("M70 82 Q80 77 90 82 L83 94 Q77 97 70 82Z", "#f3ad65");
    } else if (pet === "panda") {
        head = oval(50, 54, 13, 14, accent) + oval(110, 54, 13, 14, accent) + oval(80, 77, 39, 30, base)
            + group(oval(0, 0, 10, 13, accent), "translate(63 78) rotate(24)")
            + group(oval(0, 0, 10, 13, accent), "translate(97 78) rotate(-24)")
            + dot(63, 76, 2.5, pale) + dot(97, 76, 2.5, pale) + dot(80, 85, 4) + mouth(80, 92, sad, happy);
    } else if (pet === "capybara") {
        head = oval(55, 56, baby ? 11 : 9, 10, accent) + oval(97, 54, baby ? 11 : 9, 10, accent)
            + shape("M47 71 Q48 51 75 54 Q103 51 112 68 L123 78 Q131 94 110 101 L59 103 Q42 98 47 71Z", base)
            + oval(108, 86, baby ? 12 : teen ? 14 : 17, 10, accent) + eyes(63, 94, 76, sad, happy) + dot(118, 84, 2.7) + shape(sad ? "M105 92 Q111 88 117 92" : "M105 90 Q111 95 117 90");
    } else {
        const gills = shape(baby ? "M51 65 Q36 61 32 48 Q45 48 53 58 Q32 68 31 81 Q43 83 54 73Z"
            : teen ? "M49 66 Q31 59 26 47 Q40 46 51 58 Q30 64 23 72 Q34 80 48 75 Q31 85 31 94 Q43 93 55 82Z"
                : "M49 66 Q29 57 23 43 Q37 43 51 58 Q27 63 19 71 Q32 82 48 75 Q28 84 27 98 Q42 97 55 82Z", accent);
        body = shape("M104 117 Q130 120 142 99 Q148 119 123 131 L99 131Z", accent) + body;
        head = gills + group(gills, "translate(160 0) scale(-1 1)") + oval(80, 76, 38, 29, base)
            + oval(57, 85, 7, 3, accent) + oval(103, 85, 7, 3, accent) + eyes(64, 96, 74, sad, happy) + mouth(80, 84, sad, happy);
    }
    const outfit = full ? mantle(pet, "M52 105 Q66 96 80 108 Q94 96 108 104 L118 122 Q97 133 80 119 Q64 131 43 122Z",
        "M48 119 Q65 129 80 116 Q98 129 113 119", 80, 114) : "";
    const pawY = 133 - 23 * stage.body;
    const paws = pet === "panda" ? oval(47, pawY, 10, 10, accent) + oval(111, pawY, 10, 10, accent) : "";
    return group(body, `translate(80 133) scale(1 ${stage.body}) translate(-80 -133)`)
        + outfit + paws + group(head, `translate(80 ${baby ? 108 : 101}) rotate(${teen ? 7 : 0}) scale(${stage.head}) translate(-80 -101)`);
}

function penguinPet(age, sad) {
    const colors = ["#687287", "#4f6079", "#343d55", "#4a789a", "#485381"];
    const coat = colors[age];
    const tuft = age === 0 ? "M68 55 Q62 38 72 43 L80 52 Q87 38 93 44 L92 55Z"
        : age === 1 ? "M61 57 L68 43 L80 51 L92 39 L97 57Z" : "";
    return shape("M59 90 Q35 89 31 115 Q45 119 59 104 M101 90 Q125 89 129 115 Q115 119 101 104", coat)
        + oval(63, 131, 14, 6, "#f4aa55") + oval(97, 131, 14, 6, "#f4aa55")
        + oval(80, 105, age < 2 ? 26 : 30, 29, coat)
        + oval(80, 108, age < 2 ? 18 : 21, 21, "#fff7e8")
        + oval(80, 74, age === 0 ? 34 : 28, 28, coat)
        + (tuft ? shape(tuft, coat) : "")
        + shape("M55 74 Q61 54 80 66 Q99 54 105 74 Q107 94 80 97 Q53 94 55 74Z", "#fff7e8")
        + eyes(67, 93, 76, sad) + shape("M73 83 Q80 79 87 83 L80 89Z", "#f4aa55")
        + (age >= 2 ? shape("M59 94 Q80 105 101 94 L97 105 L84 108 L90 121 L80 123 L73 108 L62 104Z",
            ["#d47d69", "#7bcfdf", "#edc76f"][age - 2]) : "");
}

function grootPet(age, sad) {
    const bark = ["#c59669", "#b98458", "#a9744e", "#9d8454", "#a77348"][age];
    const leaf = age >= 3 ? "#b9e089" : "#91ba6c";
    const crown = [
        "M54 63 L48 46 L61 50 L69 42 L80 50 L90 41 L101 48 L113 44 L107 65",
        "M55 63 L48 39 L62 47 L69 32 L81 49 L94 34 L99 48 L114 38 L107 65",
        "M53 61 L44 34 L60 43 L68 25 L80 44 L94 25 L101 47 L118 34 L107 62"
    ][Math.min(age, 2)];
    return (age === 0 ? shape("M56 114 H104 L98 137 H62Z M52 106 H108 V117 H52Z", "#d89a7b")
        : shape("M70 92 L48 108 L40 101 L34 109 L47 120 L65 114 L62 134 H77 L80 119 L85 134 H100 L95 113 L113 119 L126 105 L120 98 L111 107 L92 91Z", bark))
        + shape(crown + " Q120 91 98 102 Q80 110 62 102 Q42 93 54 63Z", bark)
        + shape("M60 58 L65 68 M97 58 L94 63 M55 92 L65 96 M97 98 L105 93")
        + eyes(66, 94, 80, sad) + mouth(80, 91, sad)
        + shape("M82 48 Q78 31 94 30 Q100 45 82 48Z", leaf)
        + (age >= 2 ? shape("M46 109 Q26 107 27 93 Q42 91 46 109Z M114 108 Q116 91 132 91 Q134 104 114 108Z", leaf) : "")
        + (age === 4 ? shape("M53 48 Q33 47 34 29 Q52 29 53 48Z M101 43 Q103 20 125 21 Q119 39 101 43Z", leaf) : "");
}

function flowerPet(age, sad) {
    const colors = ["#f49abf", "#ee92af", "#f4a864", "#bfa4ee", "#f7c658"];
    const y = [78, 70, 63, 59, 56][age];
    const count = [5, 6, 8, 8, 10][age];
    const petals = Array.from({ length: count }, (_, index) => group(
        oval(80, y - 23, age === 0 ? 12 : 10, 15, colors[age]),
        `rotate(${index * 360 / count} 80 ${y})`
    )).join("");
    return shape(`M80 ${y + 15} Q72 103 80 122`)
        + shape("M79 117 Q50 117 46 101 Q66 98 79 117Z M79 112 Q88 92 108 96 Q104 111 79 112Z", "#8ab978")
        + shape("M57 116 H103 L97 137 H63Z M53 110 H107 V120 H53Z", age >= 3 ? "#91c8cf" : "#d59278")
        + petals + oval(80, y, 20, 20, "#fff0aa") + eyes(72, 88, y, sad) + mouth(80, y + 7, sad);
}

function lizardPet(age, sad) {
    const skin = ["#abce7c", "#8eb87c", "#79aa8b", "#7bc5b7", "#96ba66"][age];
    const spots = ["#e3e9a3", "#e5ce84", "#daab6f", "#beefe0", "#f0ce7a"][age];
    return shape("M89 114 Q135 130 135 104 Q134 93 123 98 Q136 80 145 99 Q155 133 99 134Z", skin)
        + shape("M67 99 L42 111 L31 107 L28 117 L47 121 L72 113 M88 112 L111 123 L123 116 L129 124 L113 134 L85 127Z", skin)
        + oval(80, 112, 31, 22, skin)
        + (age >= 2 ? shape("M64 66 L67 46 L79 56 L90 40 L99 61 L112 52 L110 73Z", spots) : "")
        + oval(71, 81, age === 0 ? 36 : 31, 27, skin)
        + oval(55, 72, 9, 9, spots) + oval(86, 71, 9, 9, spots)
        + eyes(55, 86, 72, sad) + shape(sad ? "M58 94 Q69 88 80 94" : "M55 88 Q69 98 83 87")
        + dot(71, 110, 4, spots) + dot(85, 115, 5, spots) + dot(99, 108, 4, spots)
        + (age === 1 ? shape("M91 97 Q104 102 109 114 L103 119 Q95 105 87 102Z", spots) : "");
}

function mousePet(age, sad) {
    const fur = ["#c5b0bf", "#b3a5bc", "#a29ab8", "#a7bed8", "#bc9fa8"][age];
    const earSize = age === 0 ? 21 : 17;
    return shape("M97 126 Q137 137 137 112 Q136 103 129 105")
        + oval(80, 111, age === 0 ? 23 : 29, 24, fur)
        + oval(61, 131, 11, 6, "#eab0bc") + oval(96, 131, 11, 6, "#eab0bc")
        + oval(53, 59, earSize, earSize, fur) + oval(107, 59, earSize, earSize, fur)
        + dot(53, 59, earSize - 7, "#ecaebf") + dot(107, 59, earSize - 7, "#ecaebf")
        + shape("M47 81 Q50 57 80 59 Q110 59 113 81 Q114 99 80 109 Q47 100 47 81Z", fur)
        + eyes(64, 96, 83, sad) + oval(80, 94, 5, 4, "#ed9eb0")
        + shape("M60 94 L37 89 M60 99 L38 102 M100 94 L123 89 M100 99 L122 102") + mouth(80, 100, sad)
        + (age >= 2 ? shape("M60 117 L78 108 L98 116 L83 131 L60 128Z", "#f7d477") + dot(77, 119, 2.5, "#c88a50") : "")
        + (age === 1 ? shape("M69 108 L80 112 L91 108 V120 L80 116 L69 120Z", "#e39ca9") : "");
}

function octopusPet(age, sad) {
    const skin = ["#efa9b9", "#e9939c", "#db817f", "#a298dc", "#e68a71"][age];
    const arm = "M59 84 Q45 88 38 101 Q29 115 22 107 Q14 102 15 113 Q18 130 37 127 Q48 125 55 114 Q43 133 52 137 Q64 143 73 118 Q66 138 76 139 Q80 140 80 127 L80 92Z";
    const rearArm = shape("M54 80 Q36 75 30 92 Q25 99 17 94 Q12 92 12 99 Q16 109 30 106 Q39 103 53 93Z", skin);
    return rearArm + group(rearArm, "translate(160 0) scale(-1 1)")
        + shape(arm, skin) + group(shape(arm, skin), "translate(160 0) scale(-1 1)")
        + oval(80, 76, age === 0 ? 34 : 38, age < 2 ? 30 : 36, skin)
        + eyes(66, 94, 77, sad) + mouth(80, 88, sad)
        + [32, 50, 59, 72, 88, 101, 110, 128].map((x, index) => dot(x, 117 + (index % 4) * 4, 2.6, "#ffdbcb")).join("")
        + (age === 1 ? shape("M49 62 Q54 44 74 39 L69 57Z", "#ffe4b5") : "")
        + (age >= 2 ? oval(61, 86, 6, 3, "#ffd1aa") + oval(99, 86, 6, 3, "#ffd1aa") : "")
        + (age === 4 ? shape("M58 43 L54 29 L68 35 L80 22 L90 35 L106 29 L102 43Z", "#f9d178") : "");
}

function lokiPet(age, sad) {
    const [green, gold, hair, skin] = ["#315744", "#d5ab62", "#322e36", "#f4c9a8"];
    const tva = age === 2 || age === 3;
    const god = age === 4;
    const horns = age < 2 || god;
    const faceY = age === 0 ? 79 : 73;
    const roots = god ? `<g fill="none" stroke="#547a58" stroke-width="3">
        <path d="M72 135 Q47 139 28 128 M84 134 Q115 141 135 125 M75 133 Q84 136 80 144"/>
        <path d="M31 101 Q15 84 23 59 Q26 39 17 23 M25 76 Q9 66 8 52 M23 57 Q38 42 30 30
            M129 101 Q145 84 137 59 Q134 39 143 23 M135 76 Q151 66 152 52 M137 57 Q122 42 130 30" stroke="#75ca91"/>
    </g>` : "";
    const cloak = !tva ? shape(god
        ? "M64 91 Q53 92 46 113 L36 137 Q80 146 124 137 L114 113 Q107 92 96 91Z"
        : "M60 95 Q51 105 45 134 Q80 141 115 134 Q109 106 100 95Z", green) : "";
    const clothes = tva
        ? shape("M66 93 L51 102 L45 121 L55 126 L61 114 L62 134 H76 L80 119 L84 134 H98 L99 114 L105 126 L115 121 L109 102 L94 93Z", age === 2 ? "#b69a7e" : "#a88b70")
            + shape("M71 95 L80 106 L89 95 L84 112 L85 122 L80 127 L75 122 L76 112Z", "#93594a")
            + shape("M88 105 H97 V111 H88Z", "#f1bd69")
        : shape(god ? "M65 95 L56 113 L49 129 L68 137 L80 125 L92 137 L111 129 L104 113 L95 95Z"
            : "M64 96 L55 108 L61 118 L62 134 H75 L80 120 L85 134 H98 L99 118 L105 108 L96 96Z", god ? "#2d4237" : "#263e38")
            + shape("M65 100 L80 109 L95 100 M62 118 L80 123 L98 118")
            + (god ? shape("M62 100 L66 94 L69 101 L65 106Z M98 100 L94 94 L91 101 L95 106Z", "#8b9c71")
                + shape("M53 128 Q64 131 69 137 M107 128 Q96 131 91 137 M73 107 L80 114 L87 107") : "");
    const hands = god ? shape("M61 105 L45 113 L35 99 L26 103 L39 124 L59 118 M99 105 L115 113 L125 99 L134 103 L121 124 L101 118", green)
        + oval(31, 100, 6, 5, skin) + oval(129, 100, 6, 5, skin) : "";
    const head = group(oval(80, 68, age === 0 ? 27 : 25, 28, hair)
        + oval(80, 77, age === 0 ? 23 : 21, 22, skin)
        + shape("M56 77 Q50 53 69 45 Q84 39 101 50 Q109 58 104 77 L96 63 Q82 64 72 54 Q66 70 56 77Z", hair)
        + eyes(71, 89, 77, sad) + mouth(80, 87, sad), `translate(0 ${faceY - 73})`);
    const helmet = horns ? shape(
        god ? "M57 61 Q48 47 46 21 Q57 31 66 49 L80 57 L94 49 Q103 31 114 21 Q112 47 103 61 L99 72 L80 64 L61 72Z"
            : age === 0 ? "M57 68 Q47 58 47 46 Q58 49 66 60 L80 64 L94 60 Q102 49 113 46 Q113 58 103 68 L100 77 L80 70 L60 77Z"
                : "M55 61 Q40 49 46 25 Q51 42 65 53 L80 59 L95 53 Q109 42 114 25 Q120 49 105 61 L99 71 L80 65 L61 71Z",
        god ? "#3b4c3d" : gold
    ) : "";
    const timeSlips = age === 3 ? `<path d="M34 110 Q21 84 39 59 M29 118 Q12 88 28 66 M123 58 Q141 85 128 104 M130 51 Q153 83 136 111"
        fill="none" stroke="#69bd9e" stroke-width="3"/>` : "";
    const bruises = sad ? oval(91, 82 + faceY - 73, 5, 3, "#b789ab")
        + shape(`M65 ${85 + faceY - 73} l4 3 M94 ${90 + faceY - 73} l4 -2 M64 121 l6 3`) : "";
    const expression = age === 1 && !sad ? shape("M66 75 L74 78 M94 75 L86 78") : "";
    return roots + timeSlips + cloak + clothes + hands + head + helmet + expression + bruises;
}

function groguPet(age, sad) {
    const skin = ["#a8bc82", "#a1b580", "#90ad76", "#a5c594", "#9ac380"][age];
    const robe = ["#bf9d7c", "#b29070", "#ad8d6f", "#997a61", "#a37f60"][age];
    const ear = "M53 66 Q37 58 19 58 Q21 76 47 85Z";
    const inner = "M44 71 L28 64 Q32 74 46 78Z";
    const pod = shape("M38 109 Q80 98 122 109 Q121 136 80 138 Q39 136 38 109Z", "#b7c5cf")
        + shape("M39 111 Q80 121 121 111");
    const tunic = shape("M60 94 Q50 107 48 129 Q80 142 112 129 Q110 106 100 94Z", robe)
        + shape("M58 99 Q79 108 102 99 L97 110 Q80 118 63 110Z", "#eedcc4")
        + shape("M75 115 L68 133 M86 115 L90 134");
    return (age === 0 ? "" : tunic) + shape(ear, skin) + group(shape(ear, skin), "translate(160 0) scale(-1 1)")
        + shape(inner, "#cba6a0") + group(shape(inner, "#cba6a0"), "translate(160 0) scale(-1 1)")
        + oval(80, 75, 36, age < 2 ? 27 : 30, skin)
        + shape("M72 60 Q80 56 88 60")
        + (sad ? eyes(65, 95, 76, true) : oval(65, 76, 8, 8, ink) + oval(95, 76, 8, 8, ink)
            + dot(63, 73, 2.3, "#fff6e7") + dot(93, 73, 2.3, "#fff6e7"))
        + mouth(80, 88, sad) + (age === 0 ? pod : "")
        + (age === 1 ? oval(80, 121, 9, 7, "#b4bbc4") : "")
        + (age === 2 ? shape("M96 109 H107 L105 119 H97Z", "#8091a3") : "")
        + (age >= 3 ? shape("M29 101 Q22 112 29 124 M132 101 Q140 112 132 124") + oval(80, 122, 7, 7, "#e6bb73") : "");
}

function horsePet(age, sad) {
    const coat = ["#e6bb91", "#d4a078", "#bd885e", "#cc9f83", "#dfb788"][age];
    const mane = ["#a57759", "#8b5e46", "#644a42", "#795976", "#875744"][age];
    const legs = shape("M54 111 L50 134 H61 L69 116 M96 112 L100 134 H111 L109 108", coat);
    return shape("M101 94 Q128 87 135 105 L141 118 Q128 123 117 108 L105 110Z", mane)
        + group(legs, "translate(5 -4)") + legs
        + oval(84, 102, age === 0 ? 27 : 35, 22, coat)
        + shape("M67 99 L81 67 Q76 50 62 48 Q52 53 43 71 L29 81 Q23 93 36 101 Q48 105 61 94Z", coat)
        + shape("M57 55 L49 35 Q63 38 67 49 L73 35 Q81 42 76 55Z", coat)
        + shape(age === 0 ? "M50 61 Q60 46 75 51 Q77 59 69 68 Q63 59 50 61Z"
            : "M48 62 Q59 44 75 51 Q86 57 88 78 L97 91 Q81 95 74 80 L70 63 Q60 60 48 62Z", mane)
        + oval(37, 89, 10, 9, "#e9c8ac") + dot(33, 87, 2)
        + (sad ? shape("M48 77 q4 -4 8 0") : dot(52, 75, 3.5))
        + shape(sad ? "M30 96 q4 -5 9 -4" : "M30 94 q4 3 9 0")
        + (age >= 2 ? shape("M76 84 Q92 81 101 89 L98 103 H79Z", age === 4 ? "#e5bd69" : "#91a8ae") : "")
        + (age === 1 ? shape("M64 93 Q69 97 74 95 L73 104 Q66 105 62 101Z", "#e69886") : "");
}

function sharkPet(age, sad) {
    const back = ["#9abdd6", "#84a9cb", "#6e94b9", "#79b7c6", "#7e99ce"][age];
    const body = age === 0 ? "M111 76 Q96 56 70 57 Q37 57 27 80 Q20 101 46 111 Q84 127 111 97Z"
        : "M119 82 Q93 55 63 58 Q35 57 20 77 Q11 95 36 109 Q79 127 119 94Z";
    return shape("M103 85 Q126 68 143 63 Q138 84 130 90 Q141 95 144 111 Q122 109 106 96Z", back)
        + shape(age === 0 ? "M67 64 Q71 50 79 45 L90 64Z" : "M67 64 Q71 44 87 34 Q91 50 109 71Z", back)
        + shape(body, back) + shape("M21 88 Q45 99 69 98 Q91 99 113 91 Q96 117 67 118 Q32 115 21 95Z", "#f6f1e8")
        + shape("M75 90 Q96 96 100 114 Q78 111 66 100Z", back)
        + (sad ? shape("M42 81 q4 -4 8 0 M33 97 q7 -6 14 -1")
            : dot(46, 79, 4) + shape("M30 92 Q41 100 55 91 M47 95 L44 91 L41 95", "#fff9e8"))
        + (age >= 2 ? shape("M59 80 l2 6 M65 81 l2 6 M71 82 l2 6") : "")
        + (age >= 3 ? oval(24, 61, 4, 4, "#c3e8eb") + oval(13, 47, 6, 6, "#c3e8eb") : "");
}

function rexPet(age, sad) {
    const hide = ["#adca78", "#88b373", "#719960", "#7ca99d", "#9ba268"][age];
    const belly = ["#f5df9f", "#eaca86", "#e2bd77", "#bde1bf", "#f2d183"][age];
    const head = age === 0 ? "M47 73 Q47 49 72 46 Q105 40 119 62 Q126 78 109 88 L92 95 Q63 100 47 73Z"
        : "M48 72 Q49 48 71 44 Q87 39 116 47 Q130 52 128 73 L113 88 Q84 94 56 88Z";
    return shape("M64 108 Q42 113 18 95 Q27 120 61 128Z", hide)
        + oval(77, 105, age === 0 ? 25 : 30, 28, hide)
        + oval(86, 111, 15, 19, belly)
        + shape("M67 108 Q50 115 54 131 Q57 138 77 135 L76 127 L69 123 L79 116Z", hide)
        + shape("M91 96 L108 102 L115 98 L117 107 L109 112 L94 107Z", hide)
        + shape(head, hide)
        + (sad ? shape("M77 63 q5 -5 10 0 M95 80 q8 -6 17 -1")
            : dot(84, 62, 4) + shape("M91 74 Q107 80 124 69 L114 80 L108 77 L104 83 L99 79 L95 81Z", "#fff7e5"))
        + (age === 1 ? shape("M46 111 L34 102 M53 114 L45 106") : "")
        + (age >= 2 ? shape("M59 55 L64 61 M67 48 L69 55 M54 99 L59 105", belly) : "")
        + (age === 4 ? shape("M64 48 L60 30 L73 37 L82 23 L90 37 L105 31 L102 48Z", "#edb959") : "");
}

const extraPets = {
    penguin: penguinPet,
    groot: grootPet,
    flower: flowerPet,
    loki: lokiPet,
    lizard: lizardPet,
    mouse: mousePet,
    octopus: octopusPet,
    grogu: groguPet,
    horse: horsePet,
    shark: sharkPet,
    trex: rexPet
};

function drawPet(pet, stage, sad) {
    if (Object.hasOwn(extraPets, pet)) return extraPets[pet](Object.values(stages).indexOf(stage), sad);
    const colors = stage === stages.full ? advancedLooks[pet].full
        : stage === stages.evolved ? advancedLooks[pet].evolved : palettes[pet];
    if (Object.hasOwn(mammalEars, pet)) return mammal(pet, colors, stage, sad);
    if (pet === "dragon") return dragon(colors, stage, sad);
    if (pet === "turtle") return turtle(colors, stage, sad);
    if (["chicken", "phoenix", "owl"].includes(pet)) return bird(pet, colors, stage, sad);
    return newCompanion(pet, colors, stage, sad);
}

export function petSketch(pet, age, mood) {
    const species = Object.hasOwn(palettes, pet) || Object.hasOwn(extraPets, pet) ? pet : "dragon";
    const stage = Object.hasOwn(stages, age) ? stages[age] : stages.baby;
    const sad = mood === "sad" && stage !== stages.evolved && stage !== stages.full;
    const art = drawPet(species, stage, sad);
    const shimmer = (x, y) => `<path d="M${x - 8} ${y} q7 -1 8 -9 q1 8 8 9 q-7 1 -8 9 q-1 -8 -8 -9Z" fill="#ffe087" stroke-width="1.8"/>`;
    const backdrop = stage === stages.full
        ? `<path d="M21 120 Q4 94 17 62 Q24 39 42 28 Q61 8 82 11 Q114 6 135 30 Q155 52 153 78 Q157 108 138 124 Q108 138 67 137 Q35 136 21 120Z"
            fill="#fff0bd" stroke="#dca85a" stroke-width="2"/>
           <path d="M18 48 l-8 -5 M35 22 l-5 -10 M81 8 V2 M125 19 l5 -8 M146 42 l8 -5"
            fill="none" stroke="#cf9748" stroke-width="2.5"/>`
        : "";
    const marks = stage === stages.full
        ? `${shimmer(21, 64)}${shimmer(137, 42)}`
        : stage === stages.evolved ? `${shimmer(24, 44)}${shimmer(135, 32)}` : "";
    return `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320" viewBox="0 0 160 150">
        <path d="M32 142 C51 136 110 136 130 142 C111 149 52 150 32 142Z" fill="#2d2d2d" opacity=".13"/>
        <g stroke="${ink}" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round">
            ${backdrop}
            ${marks}
            ${group(art, `translate(80 139) scale(${stage.size * (sad ? 0.91 : 1)}) translate(-80 -139)`)}
        </g>
    </svg>`;
}

export function petArtwork(pet, stage, mood) {
    const age = Object.hasOwn(stages, stage) ? stage : "baby";
    const form = mood === "sad" && age !== "evolved" && age !== "full" ? "sad" : "steady";
    const source = encodeURIComponent(petSketch(pet, age, form));
    return `<img class="pet-art" data-stage="${age}" data-mood="${form}" src="data:image/svg+xml,${source}" alt="" width="320" height="320" decoding="async">`;
}
