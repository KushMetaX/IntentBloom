# IntentBloom

IntentBloom is a private motor-imagery practice app. It is for a person with tetraplegia or paraplegia, or for a caregiver practicing with them, after spinal cord injury.

Open the site, pick one movement, and follow a 5 to 15 minute guided session. A timer shows the time left. The browser can read each step aloud. Afterward, log how the session felt: sensation, fatigue, stiffness, confidence, and a short note. Progress shows a streak, recent sessions, and simple charts of those ratings. Export a CSV for a clinician or caregiver.

Session notes stay in this browser (`localStorage`). There is no account and no cloud storage for health data. Voice commands are optional. The app works with a keyboard or taps, and without a microphone or speakers.

This is a practice timer and personal log. It does not diagnose, predict recovery, or replace rehabilitation care.

## Run it locally

You need Node.js 20 or newer.

```bash
npm install
npm run dev
```

Open the address Vite prints, usually `http://localhost:5173`.

Other commands:

```bash
npm test
npm run build
npm run preview
```

`npm run build` typechecks and writes the static site to `dist/`.

## Deploy on Netlify

The repo includes `netlify.toml`. Netlify uses it automatically.

1. Push this repository to GitHub.
2. In Netlify, choose **Add new site** → **Import an existing project**.
3. Pick the GitHub repo and the branch you want to publish.
4. Leave the build settings as they are in `netlify.toml`:
   - Build command: `npm run build`
   - Publish directory: `dist`
   - Node version: 22
5. Deploy. No environment variables are required.

For a manual deploy from your own machine, after `npm run build`:

```bash
npx netlify deploy --dir=dist
```

Use `npx netlify deploy --prod --dir=dist` only when you mean to replace the live site. The first time, `npx netlify login` and `npx netlify init` link the folder to a site.

Direct visits to any path fall back to `index.html`, so a refresh still opens the app.

## How to use it

1. On **Practice**, choose a movement and a length (5, 8, 10, 12, or 15 minutes).
2. Optionally tune the script for a faint or clear picture, low energy, or stiffness. Turn on **Read each step aloud** if you want the browser to speak.
3. Start. Pause, skip to the next step, replay the step, or play three soft timing tones during the echo step.
4. **Log how this feels** at any time, or wait until the timer ends.
5. Save the check-in. Ratings can be left blank.
6. **Progress** shows the streak, the last week, charts, a ratings table, and **Export CSV**.
7. **Settings** changes color (match device, light, dark, high contrast), text size, and voice commands. Deleting logs removes them from this browser only.

Keyboard during a session: Space pauses, N goes to the next step, R reads the current step.

Voice commands, when turned on, can include phrases such as `wrist extension`, `10 minutes`, `start`, `pause`, `next`, `read aloud`, `check in`, `dark`, `high contrast`, and `progress`. Some browsers send microphone audio to their own speech service. Leave voice commands off if you want every word to stay on the device. Read-aloud uses the device voice and does not need the microphone.

The CSV columns are `date`, `started_at`, `ended_at`, `movement`, `planned_minutes`, `practiced_seconds`, `completed`, `sensation`, `fatigue`, `spasticity`, `confidence`, and `note`.

## Privacy

Health and session data are written only to this browser. Exporting a CSV downloads a file to the device. Clearing the site’s data in the browser deletes the log. There is no login and no health API.

## Research backing

Motor imagery is used in rehabilitation after spinal cord injury because imagining a movement can activate movement-related brain networks when physical movement is limited. IntentBloom turns that into a short, repeatable practice and a personal log. It does not estimate clinical risk.

1. Cramer SC et al. (2007). Effects of motor imagery training after chronic, complete spinal cord injury. Motor imagery training improved motor performance and altered brain function even in chronic complete SCI. https://escholarship.org/uc/item/4hx227x3
2. Mateo S et al. (2015). Motor imagery reinforces brain compensation of reach-to-grasp movement after cervical spinal cord injury. Task-specific imagery strengthened compensatory reach-to-grasp brain networks in tetraplegia. https://pmc.ncbi.nlm.nih.gov/articles/PMC4566051/
3. Chen X et al. (2016). Functional Preservation and Reorganization of Brain during Motor Imagery in Incomplete Spinal Cord Injury. Preserved motor-imagery networks support rehabilitation potential after SCI. https://www.frontiersin.org/journals/human-neuroscience/articles/10.3389/fnhum.2016.00046/full
4. Thomschewski A et al. (2017). Imagine There Is No Plegia. Mental Motor Imagery in Patients with Spinal Cord Injury. Mental imagery remains a viable long-term rehabilitation tool in SCI. https://www.frontiersin.org/journals/neuroscience/articles/10.3389/fnins.2017.00689/full
5. Pizzolato C et al. (2021). Non-invasive approaches to functional recovery after spinal cord injury. Personalized rehabilitation planning can be informed by a person’s own longitudinal record. https://www.sciencedirect.com/science/article/abs/pii/S0014488621000170
6. Almufareh MF et al. (2023). Leveraging Motor Imagery Rehabilitation for Individuals with Disabilities. Motor imagery can support motor and cognitive practice in neurorehabilitation. https://pmc.ncbi.nlm.nih.gov/articles/PMC10572951/

## Earlier prototype

An earlier version of this repository was a local Streamlit app with a Windows launcher. That app is not the product path anymore. This site is the app.

## License

MIT. See [LICENSE](LICENSE).
