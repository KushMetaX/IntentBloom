# QuadRetain Neuro-Intent Digital Twin (QNDT)

QNDT is a local-first Streamlit prototype for motor-imagery practice after spinal cord injury. It helps a person with tetraplegia or paraplegia log intent, sensation, fatigue, and spasticity; estimate retention and risk trends; and generate a guided imagery session that can be read aloud.

All data stays on the same device in a single local SQLite database. No cloud APIs or paid services are required.

## What This Prototype Includes

- A calming one-column accessibility-first interface with light, dark, and high-contrast modes
- Large controls, voice command support, browser read-aloud, and desktop text-to-speech fallback
- A lightweight personal digital twin that tracks longitudinal neural-state snapshots in SQLite
- A predictive retention model using recent log history and a local scikit-learn regressor
- Tailored 5 to 15 minute guided motor-imagery protocols with optional echo-tone cues
- Progress charts, streak tracking, risk alerts, and CSV export for clinicians or caregivers

## Folder Structure

```text
IntentBloom/
  app.py
  Launch QNDT.cmd
  qndt_launcher.py
  build_qndt_launcher_exe.cmd
  requirements-build.txt
  requirements.txt
  README.md
  LICENSE
  .streamlit/
    config.toml
  assets/
    Logo.png
```

The file `qndt_local.db` is created automatically the first time you run the app.

## Quick Start For Non-Technical Users

On Windows, the easiest option is to double-click `QNDT Launcher.exe` if that file is present.

If the EXE is not present, double-click `Launch QNDT.cmd`.

The Windows launcher will:

- Find Python on the computer
- Create a private `.venv` for QNDT if needed
- Install or update the required packages
- Start the Streamlit app locally
- Open the app in the browser

If you prefer Terminal or PowerShell, use these two commands:

```powershell
pip install -r requirements.txt
streamlit run app.py
```

When Streamlit starts, your browser will open automatically. If it does not, copy the local address shown in the terminal into your browser.

## Simple Setup Walkthrough

1. Install Python 3.11 or newer if it is not already installed.
2. Open the `IntentBloom` folder.
3. Open Terminal or PowerShell in that folder.
4. Run `pip install -r requirements.txt`.
5. Run `streamlit run app.py`.
6. Use the top navigation to move between Dashboard, Today's Session, My Digital Twin, History, and Settings.
7. Use the large microphone area or the text box to issue commands like `start session`, `go to twin`, or `log tingle level 7`.

## Caregiver Setup For Voice-Only Use

1. Place the laptop or tablet within easy microphone range of the user.
2. On Windows, double-click `Launch QNDT.cmd` to start the app without opening Terminal manually.
3. In the app, open Settings and turn on `Auto-read protocols`.
4. If the device microphone is reliable, turn on `Auto-listen on load` for hands-free startup.
5. Keep the app open on the Today's Session page.
6. Try voice commands such as `start session`, `wrist extension`, `log sensation level 6`, `duration 10 minutes`, and `read protocol`.
7. If speech recognition is unclear, use the browser text box or Windows Voice Typing with `Win + H`.

## One-Click Windows Launcher

If you are using Windows, you can start QNDT by double-clicking `Launch QNDT.cmd`.

What the launcher does:

1. Checks whether Python is installed.
2. Creates a local virtual environment in `.venv` if needed.
3. Installs the packages from `requirements.txt`.
4. Starts the app with Streamlit.

If Python is missing, the launcher shows a simple message telling you what to install, then you can double-click the same file again.

## Windows EXE Wrapper

For environments where `.cmd` files are blocked or discouraged, QNDT also supports a packaged Windows executable wrapper named `QNDT Launcher.exe`.

Important:

1. Keep `QNDT Launcher.exe` in the same folder as `app.py` and `requirements.txt`.
2. The EXE is a launcher wrapper, not a fully standalone compiled copy of Streamlit.
3. On first run, it still creates `.venv`, installs Python packages locally, and then starts the app.

To build the EXE on Windows:

1. Open the `IntentBloom` folder.
2. Double-click `build_qndt_launcher_exe.cmd`.
3. Wait for the build to finish.
4. Use the generated `QNDT Launcher.exe` in the same folder.

Build notes:

- The build uses `qndt_launcher.py` as the launcher source.
- The build dependencies live in `requirements-build.txt`.
- The build creates an isolated `.build-venv` so the app runtime environment stays separate.

## Privacy

QNDT stores everything in a local SQLite file on the same device. The app does not upload health information, transcripts, or predictions to the cloud.

## Research Backing

Motor imagery helps preserve and strengthen motor networks after spinal cord injury by repeatedly activating movement-related brain circuits even when physical movement is limited. A lightweight digital twin adds value by turning daily self-reports into personalized forecasts and adaptive practice plans, helping the user respond earlier to drops in consistency, rising spasticity, or fading sensory vividness.

1. Cramer SC et al. (2007). Effects of motor imagery training after chronic, complete spinal cord injury. Motor imagery training improved motor performance and altered brain function even in chronic complete SCI. Link: https://escholarship.org/uc/item/4hx227x3
2. Mateo S et al. (2015). Motor imagery reinforces brain compensation of reach-to-grasp movement after cervical spinal cord injury. Task-specific imagery strengthened compensatory reach-to-grasp brain networks in tetraplegia. Link: https://pmc.ncbi.nlm.nih.gov/articles/PMC4566051/
3. Chen X et al. (2016). Functional Preservation and Reorganization of Brain during Motor Imagery in Incomplete Spinal Cord Injury. Preserved motor-imagery networks support long-term plasticity and rehabilitation potential after SCI. Link: https://www.frontiersin.org/journals/human-neuroscience/articles/10.3389/fnhum.2016.00046/full
4. Thomschewski A et al. (2017). Imagine There Is No Plegia. Mental Motor Imagery in Patients with Spinal Cord Injury. Mental imagery remains a viable long-term rehabilitation tool in SCI. Link: https://www.frontiersin.org/journals/neuroscience/articles/10.3389/fnins.2017.00689/full
5. Pizzolato C et al. (2021). Non-invasive approaches to functional recovery after spinal cord injury. Personalized digital twins can help coordinate rehabilitation, prediction, and intervention selection. Link: https://www.sciencedirect.com/science/article/abs/pii/S0014488621000170
6. Almufareh MF et al. (2023). Leveraging Motor Imagery Rehabilitation for Individuals with Disabilities. Motor imagery can refine motor and cognitive performance in neurorehabilitation populations. Link: https://pmc.ncbi.nlm.nih.gov/articles/PMC10572951/

## Testing Instructions

After the app opens, test with these sample inputs:

1. On Today's Session, select `Wrist extension`, type `I can picture a gentle lift through my wrist and forearm with a warm tingling at the back of my hand`, set sensation to `6`, duration to `10`, fatigue to `3`, spasticity to `2`, confidence to `7`, and save the session.
Expected behavior: the app creates a guided protocol, updates the streak, stores the session, and shows a 14-day projection.

2. Use the voice command text box and enter `show my twin`.
Expected behavior: navigation switches to the My Digital Twin page.

3. Enter `log tingle level 7` and `duration 12 minutes`.
Expected behavior: the session sliders update to the spoken values.

4. Open History and export the CSV.
Expected behavior: a clinician-ready CSV download starts with session details and risk metrics.

## Troubleshooting

- If live microphone transcription does not work, use the browser audio recorder, the text command box, or Windows Voice Typing.
- If desktop read-aloud does not speak, use the browser `Read aloud` button inside the app.
- Desktop microphone capture may need extra OS audio permissions on some machines; browser audio capture still works without extra setup.
