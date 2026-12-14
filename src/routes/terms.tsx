import { createFileRoute, Link } from '@tanstack/react-router';
import { LegalBlock, LegalPage } from '@/components/LegalPage';
import { GAME_TITLE } from '@/data/case001';
import { LEGAL } from '@/data/legal';

export const Route = createFileRoute('/terms')({
  head: () => ({ meta: [
    { title: `Terms of Use | ${GAME_TITLE}` },
    { name: 'description', content: `Rules for playing ${GAME_TITLE}: fictional content, safe play, accounts and fair use.` },
    { property: 'og:title', content: `Terms of Use | ${GAME_TITLE}` },
    { property: 'og:description', content: 'Fictional content, safe play, accounts and fair use.' },
    { property: 'og:type', content: 'website' },
    { name: 'twitter:card', content: 'summary' },
  ] }),
  component: Terms,
});

function Terms() {
  return <LegalPage title="Terms of Use">
    <LegalBlock title="The game">
      <p>{GAME_TITLE} is a free game run by {LEGAL.owner}, {LEGAL.country}. By playing you agree to these terms and to the <Link to="/privacy">Privacy Policy</Link>.</p>
    </LegalBlock>
    <LegalBlock title="Everything is fiction">
      <p>All cases, ghosts, thieves, names and stories are made up. They are not reports of real crimes, real people or real places, including the cases shown for your area. The ghosts are pictures placed over your camera view; the game does not detect anything real.</p>
    </LegalBlock>
    <LegalBlock title="Who can play">
      <p>The game has spooky themes, sudden scares, flashing effects and vibration. It is meant for players aged {LEGAL.minAge} and above. If you are under 18, play with a parent’s or guardian’s permission. If flashing lights or sudden scares affect you, turn the effects off in the hunt settings or do not play.</p>
    </LegalBlock>
    <LegalBlock title="Play safely">
      <ul>
        <li>Stay aware of what is around you. Do not play while walking on roads, driving, riding or near stairs, water or traffic.</li>
        <li>Do not enter private property, restricted places or unsafe areas to play.</li>
        <li>Do not point your camera at people who have not agreed to it.</li>
        <li>You play at your own risk.</li>
      </ul>
    </LegalBlock>
    <LegalBlock title="Your account">
      <p>You sign in with your own mobile number. Keep your SMS codes private. Guests can play one case and their progress is not saved. You can delete your account at any time on the <Link to="/delete-account">Delete account</Link> page.</p>
    </LegalBlock>
    <LegalBlock title="Fair use">
      <p>Do not cheat, change your progress by unofficial means, misuse the SMS sign-in, or try to break or overload the game. We may suspend accounts that do.</p>
    </LegalBlock>
    <LegalBlock title="No purchases">
      <p>The game has no payments, no in-app purchases and no ads. XP and rewards have no money value.</p>
    </LegalBlock>
    <LegalBlock title="Availability">
      <p>The game is provided as it is. It may change, pause or stop, and we cannot promise it will always work on every phone. To the extent the law allows, we are not liable for loss or injury arising from playing.</p>
    </LegalBlock>
    <LegalBlock title="Contact">
      <p>Questions or complaints: <a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a>. These terms are governed by the laws of {LEGAL.country}.</p>
    </LegalBlock>
  </LegalPage>;
}
