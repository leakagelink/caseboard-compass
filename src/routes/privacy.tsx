import { createFileRoute, Link } from '@tanstack/react-router';
import { LegalBlock, LegalPage } from '@/components/LegalPage';
import { GAME_TITLE } from '@/data/case001';
import { LEGAL } from '@/data/legal';

export const Route = createFileRoute('/privacy')({
  head: () => ({ meta: [
    { title: `Privacy Policy | ${GAME_TITLE}` },
    { name: 'description', content: `What ${GAME_TITLE} collects, why, who receives it and how to delete your account and data.` },
    { property: 'og:title', content: `Privacy Policy | ${GAME_TITLE}` },
    { property: 'og:description', content: 'What the game collects, why, and how to delete your data.' },
    { property: 'og:type', content: 'website' },
    { name: 'twitter:card', content: 'summary' },
  ] }),
  component: Privacy,
});

function Privacy() {
  return <LegalPage title="Privacy Policy">
    <LegalBlock title="Who we are">
      <p>{GAME_TITLE} is a fictional ghost-hunting game run by {LEGAL.owner}, {LEGAL.country}. Questions or requests: <a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a>.</p>
    </LegalBlock>
    <LegalBlock title="What we collect and why">
      <ul>
        <li><strong>Mobile number.</strong> You enter it to sign in. We use it only to send you a one-time SMS code and to recognise your account. We never use it for marketing.</li>
        <li><strong>Game progress.</strong> Cases solved, XP, achievements, hunt results and your chosen difficulty are saved to your account so you can continue on another device.</li>
        <li><strong>Approximate area.</strong> Only if you tap “YES — Hunt near me”. Your position is rounded to a grid square of roughly 1 km and that square is saved to give you local fictional cases. We do not save your exact position and we do not track your movement.</li>
        <li><strong>Sign-in safety records.</strong> When a code is requested or checked we save the mobile number, the internet (IP) address and the time, to stop misuse of the SMS service.</li>
      </ul>
    </LegalBlock>
    <LegalBlock title="Camera, motion and sound">
      <ul>
        <li><strong>Camera.</strong> Asked for only when you start a camera hunt. The picture stays on your device: it is never recorded, saved or sent to us or anyone else.</li>
        <li><strong>Phone movement.</strong> The game reads how you turn your phone to aim the scanner. This stays on your device.</li>
        <li><strong>Sound, vibration and story voice.</strong> Made on your device. No microphone is used.</li>
      </ul>
    </LegalBlock>
    <LegalBlock title="Guest play">
      <p>If you play as a guest, no account is created and no progress is saved online. A guest marker is kept in your browser tab until you close it.</p>
    </LegalBlock>
    <LegalBlock title="Stored on your device">
      <p>The game keeps your sign-in session and your hunt settings (difficulty, camera effects, sound) in your browser’s storage so you stay signed in and keep your settings.</p>
      <p>Our hosting provider sets one strictly necessary cookie. It makes sure every page you load comes from the same version of the site. It holds no information about you and expires within 7 days.</p>
    </LegalBlock>
    <LegalBlock title="Visit statistics">
      <p>We use Lovable’s visitor analytics. It uses no cookies, stores nothing on your device, doesn’t keep IP addresses and doesn’t identify visitors. Lovable collects this data for us. <a href="https://lovable.dev/privacy" target="_blank" rel="noreferrer">Lovable’s privacy policy</a> explains how it handles it.</p>
      <p>It records the pages visited, where visitors came from, their country, browser, operating system and device type, how long they stay, how fast pages load, errors, which buttons and links are clicked, and a few game events (a hunt started, a ghost found, a ghost defeated, a story shown, with the case, the difficulty and whether it was guest play). Detailed data is kept for 90 days and daily summaries for a year.</p>
      <p>We record clicks and other actions for every visitor, unless your browser sends a Global Privacy Control signal. We count basic visit statistics for every visitor: pages visited, time on page, page speed and errors. This uses no cookies and doesn’t identify you.</p>
    </LegalBlock>
    <LegalBlock title="Who receives your data">
      <ul>
        <li><strong>Lovable</strong> hosts the game and its database, where your account, progress, approximate area and sign-in safety records are stored.</li>
        <li><strong>Comnexa</strong> receives your mobile number to send and check the SMS code.</li>
        <li><strong>Google Fonts</strong> delivers the game’s lettering; your browser contacts Google to load it.</li>
      </ul>
      <p>We do not sell your data and we show no ads.</p>
    </LegalBlock>
    <LegalBlock title="How long we keep it and how to delete it">
      <p>We keep your account, progress, approximate area and sign-in safety records until you delete your account. You can delete your account and all of this data yourself at any time on the <Link to="/delete-account">Delete account</Link> page, or by emailing <a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a>. You can also ask us for a copy of your data or to correct it.</p>
    </LegalBlock>
    <LegalBlock title="Children">
      <p>The game has spooky themes and is not meant for children under {LEGAL.minAge}. We do not knowingly collect data from them. If you believe a child has signed up, email us and we will delete the account.</p>
    </LegalBlock>
    <LegalBlock title="Changes">
      <p>If this policy changes we will update this page and the date at the top.</p>
    </LegalBlock>
  </LegalPage>;
}
