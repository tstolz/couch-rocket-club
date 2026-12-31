# Couch Rocket Club

[Deutsch](README.de.md)

A two-screen fireworks simulator for families. Light rockets on a tablet and watch them burst on the TV. The laptop runs the server and sends picture and sound to the TV over HDMI. Both views work in a browser over your home network, with no internet connection needed after you download the project.

## Installation

You’ll need [Python 3.10 or later](https://www.python.org/downloads/) on the laptop, a current browser on both devices, and a shared home network. The simulator uses Python’s standard library and includes the artwork and sound effects.

On GitHub, choose **Code → Download ZIP** and extract the archive, or clone the repository with Git. Open the project folder containing `server.py` and the `public` directory.

### Windows

Double-click **Start Couch Rocket Club.cmd**. The TV view opens in your default browser, and the server window prints the address to open on the tablet.

You can also run this from a terminal in the project folder.

```powershell
py -3 server.py
```

If `py` is unavailable, check your version with `python --version` and run `python server.py` if it is Python 3.10 or later.

### macOS and Linux

Open a terminal in the project folder and run the following command.

```sh
python3 server.py
```

### Connect the TV and tablet

1. Connect the laptop to your TV over HDMI. Open the [TV view](http://localhost:8765/tv) on the laptop, move it to the TV, and choose **Fullscreen**.
2. On the tablet, scan the QR code on the TV or open the tablet address printed in the server window. If several addresses are listed, pick the one for the network both devices are using. If Windows asks for firewall access, allow Python on **private networks**.
3. Sound is on by default. Some browsers wait for the first tap or click on each device. Use **Sound on** to enable it manually and **Sound off** to mute it. The tablet has its own **Fullscreen** button (⛶). Start with the volume low. Use **–** to hide the TV controls. To try the whole setup on one computer, open the [TV view](http://localhost:8765/tv) and the [launch pad](http://localhost:8765/pad) in separate windows.

Each screen follows its browser’s preferred language. German browser settings show the German interface. All other languages use English.

## How to play

- Tap a rocket or battery on the wooden shelf. Swipe the bright tip of the virtual match along the striking strip to the right, then hold still for a moment.
- Drag the flame to the glowing ring and hold it there until the fuse lights. The fuse burns for about three to four seconds, and the rocket takes about four seconds to climb. Several tablets can play at once.
- **Kids mode** is on by default. It gives the match more time to burn and makes the target easier to reach. **Help me light it** lights the virtual fuse with one tap.
- Choose **Test a rocket** or press the **spacebar** to launch a demo from the TV view. **Finale** plays a sequence of fireworks. Press **H** to show or hide the TV controls.

The fuse, liftoff, and burst use local WAV effects. Web Audio adds the rising whistle, crackles, and the audio handoff from the tablet to the TV.

## Server options

The server runs as long as its window is open. Press **Ctrl+C** to stop it.

By default, the server listens on port `8765` on your home network. If that port is in use, add `--port 8766` to the launch command and use the new addresses it prints. To run both views on the laptop only, add `--host 127.0.0.1`.

## License

The project is under the [MIT License](LICENSE). It covers the code, documentation, artwork, and bundled sound effects to the extent the rights holder can license them.

The three WAV effects in `public` for the fuse, liftoff, and burst were AI-generated with OpenAI Sound.

