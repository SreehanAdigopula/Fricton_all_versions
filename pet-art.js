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
    unicorn: ["#fff0f8", "#d8a8ee", "#ffdf96"],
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
    unicorn: { evolved: ["#d3f3ff", "#9ea9ee", "#ffdf96"], full: ["#fff0fc", "#c386e8", "#ffdc79"], mantle: "#7154a6", emblem: "M0 -6 L5 0 L0 6 L-5 0Z" },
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
    if (pet === "unicorn") {
        body = shape("M105 113 Q138 98 135 123 Q131 137 114 129Z", accent) + body;
        head = shape("M47 77 Q35 50 59 38 Q81 21 104 39 Q127 42 119 73 L110 94Z", accent)
            + shape("M51 69 L49 45 Q58 39 66 57 L91 54 Q101 39 108 48 L107 65 Q116 82 100 96 Q79 109 55 96 Q42 87 51 69Z", base)
            + shape(baby ? "M72 52 L79 38 L86 52Z" : teen ? "M70 52 L79 29 L87 52Z" : "M69 52 L79 21 L88 52Z", pale)
            + (baby ? "" : shape("M74 40 L85 46")) + eyes(63, 96, 77, sad, happy) + mouth(80, 86, sad, happy);
    } else if (pet === "griffin") {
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

function drawPet(pet, stage, sad) {
    const colors = stage === stages.full ? advancedLooks[pet].full
        : stage === stages.evolved ? advancedLooks[pet].evolved : palettes[pet];
    if (Object.hasOwn(mammalEars, pet)) return mammal(pet, colors, stage, sad);
    if (pet === "dragon") return dragon(colors, stage, sad);
    if (pet === "turtle") return turtle(colors, stage, sad);
    if (["chicken", "phoenix", "owl"].includes(pet)) return bird(pet, colors, stage, sad);
    return newCompanion(pet, colors, stage, sad);
}

export function petSketch(pet, age, mood) {
    const species = Object.hasOwn(palettes, pet) ? pet : "dragon";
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
