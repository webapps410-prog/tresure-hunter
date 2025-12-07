let team = localStorage.getItem("team");
document.getElementById("teamName").innerText = "Team: " + team;

// Read URL parameters (used when scanning QR)
let params = new URLSearchParams(window.location.search);
let setLevel = params.get("setLevel");

// 🔥 Auto-detect correct DB path
let teamDBPath = "teams/" + team;
firebase.database().ref(teamDBPath).once("value").then(s => {
    if (!s.exists()) {
        teamDBPath = team;  // fallback to root if teams/TEAM not found
    }

    if (setLevel) {
        // ✔ QR scanned → update Firebase to this new level
        let newLevel = parseInt(setLevel);
        firebase.database().ref(teamDBPath).update({
            currentLevel: newLevel
        }).then(() => {
            window.history.replaceState({}, document.title, window.location.pathname);
            loadLevel(newLevel);
        });
    } else {
        // ✔ Normal load → get latest level from Firebase
        firebase.database().ref(teamDBPath + "/currentLevel").once("value").then(snap => {
            let level = snap.val() || 1;
            loadLevel(level);
        });
    }

    // ✔ Real-time listener: if DB changes, page auto updates
    firebase.database().ref(teamDBPath + "/currentLevel").on("value", snap => {
        let lv = snap.val();
        if (lv && lv !== window.currentLevel) {
            loadLevel(lv);
        }
    });
});

function loadLevel(level) {
    window.currentLevel = level;
    window.nextLevel = level + 1;

    document.getElementById("levelDisplay").innerText = "Level: " + level;
    document.getElementById("scanBtn").style.display = "none";
    document.getElementById("message").innerText = "";
    document.getElementById("answerInput").value = "";

    firebase.database().ref("questions/" + level).once("value").then(snap => {
        let data = snap.val();
        if (!data) {
            document.getElementById("clueText").innerText = "🎉 Game Completed!";
            document.getElementById("answerInput").style.display = "none";
            document.querySelector("button[onclick='checkAnswer()']").style.display = "none";
            return;
        }
        document.getElementById("clueText").innerText = data.question;
        window.correctAnswer = data.answer.toLowerCase();
    });
}

function checkAnswer() {
    let ans = document.getElementById("answerInput").value.trim().toLowerCase();
    let messageEl = document.getElementById("message");

    if (!ans) {
        messageEl.innerText = "Enter an answer!";
        messageEl.style.color = "#ff4444";
        return;
    }

    if (ans === window.correctAnswer) {
        messageEl.innerHTML = "🎉 Correct! Now scan QR for Level " + window.nextLevel;
        messageEl.style.color = "#4CAF50";
        document.getElementById("scanBtn").style.display = "block";
    } else {
        messageEl.innerText = "❌ Wrong answer, try again!";
        messageEl.style.color = "#ff4444";
    }
}

function goScan() {
    alert("Find and scan the QR for Level " + window.nextLevel + ".");
}

// ENTER key submit
document.getElementById("answerInput").addEventListener("keypress", function (event) {
    if (event.key === "Enter") checkAnswer();
});
