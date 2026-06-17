let socket = null;

function connect(){
    socket = new WebSocket(`ws${location.protocol === "https:" ? "s" : ""}://${location.host}/ws`);

    socket.onopen = () => console.log("WebSocket connected");

    socket.onmessage = (event) => {
        const msg = JSON.parse(event.data);

        switch (msg.type) {
            case "waiting":
                onWaiting();
                break;
            case "matched":
                onMatched();
                break;
            case "start":
                onStart(msg.your_turn);
                break;
            case "shot_result":
                onShotResult(msg.cell, msg.result, msg.ship || []);
                break;
            case "incoming_shot":
                onIncomingShot(msg.cell, msg.result, msg.ship || []);
                break;
            case "lost_connect":
                onLostConnect();
                break;
            case "error":
                console.warn("Server error:", msg.message);
                break;
        }
    };

    socket.onclose = () => console.log("WebSocket disconnected");
}

function sendReady(board) {
    socket.send(JSON.stringify({ type: "ready", board: board }));
}

function sendShot(cell) {
    socket.send(JSON.stringify({ type: "shot", cell: cell }));
}

connect();
