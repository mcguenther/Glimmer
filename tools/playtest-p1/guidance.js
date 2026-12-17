// The last line is only shown on explicit request. Search scenes use their own shrinking circles.
const de = {
  transferDone: ['Auf dem Glas ist ein Stempel.', 'Oben im Flur ist eine Luke aufgegangen.', 'Klicke auf dem Oberdeck über dem Aufzug auf die Werkstatt.'],
  assemble: ['Das Glas allein hält nicht.', 'Im Koffer ist schon ein Messingring um ein anderes Glas.', 'Nimm im Koffer das Monokel und klicke dort auf das Bündelprisma.'],
  socket: ['Der Sender wartet auf sein letztes Teil.', 'Die Fassung ist dreieckig.', 'Nimm die Resonanzlinse aus dem Koffer und klicke auf das Dreieck.'],
  connect: ['Der Sender hat keinen Strom.', 'Unter der Linse liegen Leitungen.', 'Klicke auf die eingesetzte Linse und verbinde die Leitungen.'],
  wiring: ['Folge der leuchtenden Leitung von links.', 'Kurz vor dem Ziel macht der Strom einen Umweg nach unten.', 'Verbinde die ersten vier Felder oben. Gehe eins nach unten, eins nach rechts und wieder hoch zum Ausgang.'],

  intro: ['Wo könnte das Schiff seine Stimme haben?', 'Sein Herz liegt im Kern.', 'Nimm die rechte Tür im Flur und untersuche die Klappe unter dem Kristall.'],
  explore: ['Die Säule klingt ganz schief.', 'Schau dir ihren Sockel genauer an.', 'Klicke auf die Lupe an der Schutzklappe.'],
  uncovered: ['Jetzt kommen wir an die Technik heran.', 'Am Sockel ist eine Konsole.', 'Klicke auf die freigelegte Konsole unter dem Kristall.'],
  need: ['Uns fehlt ein sauberer Ton.', 'Im Kabinett liegen ein paar seltsame Instrumente.', 'Geh ins Kuriositätenkabinett und finde alle drei Dinge. Dann bekommst du die Stimmgabel.'],
  carry: ['Das Schiff braucht einen Vergleichston.', 'Die Stimmgabel passt zur Liedkonsole im Kern.', 'Geh zum Kern. Räume die Klappe frei, nimm die Stimmgabel aus dem Koffer und klicke auf die Konsole.'],
  tune: ['Die Stimmgabel gibt den Ton vor.', 'Jetzt ist die Konsole bereit.', 'Öffne im Kern die leuchtende Konsole und gleiche die beiden Wellen an.'],
  sliders: ['Vergleiche die Formen der beiden Wellen.', 'Stelle zuerst die Tonhöhe ein. Achte auf den Abstand der Spitzen.', 'Schiebe Tonhöhe auf etwa 80 %, Wärme auf 70 % und Lautstärke auf 60 %.'],
  returnCue: ['Hörst du das Echo?', 'Etwas im Kabinett antwortet auf unser Lied.', 'Geh ins Kuriositätenkabinett und suche den leuchtenden Aufziehschlüssel.'],
  ascend: ['Im Flur hat sich etwas verändert.', 'Hörst du den Aufzug zwischen den Türen?', 'Geh zum Flur und drücke in der Mitte auf „Zum Oberdeck“.'],
  seekLight: ['Auf dem Oberdeck gibt es eine Spur.', 'Im Arboretum wächst etwas Besonderes.', 'Finde alle Dinge im Arboretum. Du erhältst eine Laternenblüte für die dunkle Ecke auf dem Aussichtsdeck.'],
  bringLight: ['Wo wäre ein wenig Licht willkommen?', 'Auf dem Aussichtsdeck liegt etwas im Schatten.', 'Geh zum Aussichtsdeck. Nimm die Laternenblüte aus dem Koffer und klicke rechts in die dunkle Ecke.'],
  prism: ['Das Licht hat etwas sichtbar gemacht.', 'Auf dem Aussichtsdeck funkelt etwas.', 'Suche auf dem Aussichtsdeck rechts unterhalb der Blüte nach dem Prisma.'],
};
const en = {
  transferDone: ['There’s a stamp on the glass.', 'A hatch opened upstairs.', 'On the upper deck click the workshop above the lift.'],
  assemble: ['The glass needs a frame.', 'There is a brass ring around another piece of glass in your case.', 'Take the monocle in the case and click the focusing prism there.'],
  socket: ['The transmitter is missing a part.', 'Look at the triangular mount.', 'Take the resonance lens from your case and click the triangle.'],
  connect: ['The transmitter needs power.', 'The wiring is beneath the lens.', 'Click the installed lens to connect the circuit.'],
  wiring: ['Follow the glowing pipe from the left.', 'Near the end the path dips down.', 'Connect the first four tiles across the top. Go down one, right one and back up to the exit.'],

  intro: ['Where does the ship keep its voice?', 'Its heart is in the Core.', 'Take the right door in the corridor and inspect the cover under the crystal.'],
  explore: ['That column sounds out of tune.', 'Look closer at its base.', 'Click the magnifying glass on the cover.'],
  uncovered: ['Now we can reach the controls.', 'There’s a console at the base.', 'Click the exposed console below the crystal.'],
  need: ['We need a pure note.', 'There are some odd instruments in the Cabinet.', 'Go to the Cabinet of Curiosities and find all three objects to get the tuning fork.'],
  carry: ['The ship needs a reference note.', 'The tuning fork fits the song console in the Core.', 'Go to the Core. Clear the cover, take the tuning fork from the case and click the console.'],
  tune: ['The tuning fork gives us a reference.', 'The console is ready now.', 'Open the glowing console in the Core and match the two waves.'],
  sliders: ['Compare the shapes of the waves.', 'Start with pitch. Watch the spacing between peaks.', 'Set pitch to about 80%, warmth to 70% and volume to 60%.'],
  returnCue: ['Can you hear the echo?', 'Something in the Cabinet answers our song.', 'Go to the Cabinet of Curiosities and find the glowing winding key.'],
  ascend: ['Something changed in the corridor.', 'Hear the lift between the doors?', 'Go to the corridor and press “Upper deck” between the doors.'],
  seekLight: ['There’s a clue on the upper deck.', 'Something unusual grows in the Arboretum.', 'Find everything in the Arboretum to get a lantern bloom for the dark corner on the Observation Deck.'],
  bringLight: ['Where would a little light help?', 'Something on the Observation Deck is in shadow.', 'Go to the Observation Deck. Take the lantern bloom from the case and click the dark corner on the right.'],
  prism: ['The light revealed something.', 'Something sparkles on the Observation Deck.', 'Look below the bloom on the right of the Observation Deck for the prism.'],
};
export const guidance = { de, en };
for (const tips of Object.values(guidance)) {
  tips.use = tips.returnWith = tips.carry;
  tips.dark = tips.seekLight;
  tips.light = tips.bringLight;
}
