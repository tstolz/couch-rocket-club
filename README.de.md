# Couch Rocket Club

[English](README.md)

Zündet auf dem Tablet virtuelle Raketen und schaut am Fernseher zu. Der Laptop betreibt den Server und liefert Bild und Ton per HDMI. Beide Ansichten laufen im Browser und brauchen nach dem Download keine Internetverbindung.

## Installation

Du brauchst [Python 3.10 oder neuer](https://www.python.org/downloads/) auf dem Laptop und einen aktuellen Browser auf beiden Geräten. Laptop und Tablet müssen mit demselben Heimnetz verbunden sein. Die Anwendung verwendet die Python-Standardbibliothek und bringt die Grafiken und Töne mit.

Lade das Projekt auf GitHub über **Code → Download ZIP** herunter und entpacke die ZIP-Datei. Alternativ kannst du das Repository mit Git klonen. Öffne den entpackten oder geklonten Ordner, in dem `server.py` und der Ordner `public` liegen.

### Windows

Doppelklicke auf **Start Couch Rocket Club.cmd**. Das Startfenster zeigt die Adresse für das Tablet an. Die TV-Ansicht öffnet sich im Standardbrowser.

Der Server lässt sich auch im Terminal aus dem Projektordner starten.

```powershell
py -3 server.py
```

Falls der Befehl `py` nicht verfügbar ist, prüfe die Version mit `python --version` und verwende bei Python 3.10 oder neuer `python server.py`.

### macOS und Linux

Öffne ein Terminal im Projektordner und starte den Server.

```sh
python3 server.py
```

### Fernseher und Tablet verbinden

1. Verbinde den Laptop per HDMI mit dem Fernseher. Öffne auf dem Laptop die [TV-Ansicht](http://localhost:8765/tv) und zeige sie auf dem Fernseher. Über **Vollbild** nutzt du den ganzen Bildschirm.
2. Scanne mit dem Tablet den QR-Code am Fernseher oder öffne die Tablet-Adresse, die im Startfenster steht. Falls mehrere Adressen angezeigt werden, wähle die des gemeinsamen Heimnetzes. Falls Windows nach einer Firewall-Freigabe fragt, erlaube Python den Zugriff in **privaten Netzwerken**.
3. Der Ton ist standardmäßig eingeschaltet. Manche Browser warten auf das erste Tippen oder Klicken auf jedem Gerät. Mit **Ton an** kannst du den Ton vorher freigeben, mit **Ton aus** schaltest du ihn stumm. Das Tablet hat eine eigene **Vollbild**-Taste (⛶). Stell die Lautstärke zuerst leise ein. Mit **–** blendest du die Bedienelemente am Fernseher aus. Zum Testen auf einem einzigen Gerät kannst du die [TV-Ansicht](http://localhost:8765/tv) und das [Zündpult](http://localhost:8765/pad) in getrennten Fenstern öffnen.

Jede Ansicht richtet sich nach der bevorzugten Sprache des Browsers. Bei Deutsch erscheint die Oberfläche auf Deutsch. Für alle anderen Sprachen wird Englisch verwendet.

## Zünden und zuschauen

- Tippe am Tablet eine Rakete oder Batterie im Holzregal an. Wische den hell markierten Kopf des virtuellen Streichholzes über den Reibestreifen nach rechts und halte ihn kurz still.
- Zieh die Flamme zum hellen Ring neben der Rakete und halte sie dort, bis die Zündschnur brennt. Die Schnur brennt rund drei bis vier Sekunden. Danach steigt die Rakete rund vier Sekunden auf. Mehrere Tablets dürfen mitspielen.
- Der **Kindermodus** ist voreingestellt. Er lässt das Streichholz länger brennen und vergrößert den Zielbereich. **Hilfe beim Zünden** entzündet die virtuelle Zündschnur per Knopfdruck.
- **Rakete testen** oder die **Leertaste** startet eine Testrakete am TV. **Finale** spielt eine Feuerwerksfolge ab. Mit **H** blendest du die TV-Bedienleiste ein oder aus.

Die Zündschnur, der Raketenstart und der Knall nutzen lokale WAV-Effekte. Web Audio ergänzt das Pfeifen beim Aufstieg, das Knistern und die räumliche Mischung.

## Server beenden und Optionen

Der Server läuft, solange das Startfenster geöffnet ist. Mit **Strg+C** beendest du ihn.

Der Server lauscht standardmäßig im Heimnetz auf Port `8765`. Hänge `--port 8766` an den Startbefehl an, wenn der Port bereits belegt ist, und verwende anschließend die neu angezeigten Adressen. Wenn du beide Ansichten nur auf dem Laptop testen möchtest, hänge `--host 127.0.0.1` an.


## Lizenz

Das Projekt steht unter der [MIT-Lizenz](LICENSE). Sie gilt für den Code, die Dokumentation, die Grafiken und die mitgelieferten Soundeffekte, soweit der Rechteinhaber daran Rechte einräumen kann.

Die drei WAV-Effekte im Ordner `public` für Zündschnur, Raketenstart und Knall wurden mit OpenAI Sound KI-generiert.
