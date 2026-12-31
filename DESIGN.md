# Design rules

How StudyTracker decides what a screen looks like. Each rule comes from one of nine
books; rules 13 to 16 and one skin also draw on a longer list named at the end. The nine were read through published summaries, notes and excerpts, not cover to
cover, so where the book itself says otherwise, the book wins.

## Rules

1. **Five text sizes: 12, 14, 18, 24, 36.** All are steps of the printers' scale, and
   nothing is smaller than 12px. Tailwind's own sizes are switched off in `src/index.css`,
   and `src/test/design.test.ts` fails if another size appears. Only the timer's digits
   stand outside the scale. (Bringhurst, Müller-Brockmann)
2. **Show the data first.** A number comes back on the same screen only where it answers
   another question. Decoration is allowed where there is no data, such as an empty screen, and
   never next to it in the same strength. (Tufte)
3. **Same scale, same meaning.** Bars in one card share one scale, so twice as long is
   twice as much. Charts of the same thing share their axes and stand side by side instead
   of on top of each other. (Tufte)
4. **The ink matches the number.** One lit pane of the pyramid is one percent, and a canvas in the Louvre is painted as high as its project is done. On its plan
   the coloured floor of a wing is the percent of the project, and one step of its stairs is five percent, as is one stone on the garden path in Kyoto. The water in the timer's basin covers its share
   of the circle, not of its height, because a circle narrows towards the top. In Vietnam things are
   counted: a bunch or a lantern is 4% of a session, a flower over the door is 1% of all work. The Eiffel Tower and the pagoda are read against a level line, so there it is the height that counts. (Tufte)
5. **Always answer "compared to what".** Hours stand against a target, pace against the
   pace the deadline needs, hours spent against work done. (Tufte)
6. **Pick the mark by the kind of data.** Length and position for amounts, light to dark
   for order, hue for which project. A dot in a project's colour means that project and
   nothing else. (Bertin)
7. **Judge a colour by its neighbours.** Two colours of equal lightness melt together at
   the edge, so touching projects are parted by a line. The same effect is used on purpose
   for the glass of the pyramid and the ring around the timer's clock: tones this close to each other
   read as one quiet surface. (Albers)
8. **Red is for trouble.** A colour means what people agreed it means, so red marks a
   missed or missing deadline, a high priority and deleting, and nothing neutral. New
   projects are never given red by the app. The Louvre skin's house red is darker and stays
   on surfaces and controls, never on a result that could then be read as bad news.
   (Pastoureau)
9. **The words beside a picture decide how it is read.** Every card's title is followed by
   what it found, not by how it was made. The wording lives in `src/lib/findings.ts`.
   (Berger)
10. **Let the value carry its label.** "2.3h of 6h", "68h studied in total", not a label
    in one corner and a number in another. Make something stand out by quieting what is
    around it. (Wathan and Schoger)
11. **One grid.** Cards sit on twelve columns, numbers align right, and projects keep the
    order of the opening card wherever deadlines are compared. The grid helps and does not
    guarantee anything. (Müller-Brockmann)
12. **Finished steps back, next steps forward.** A full bar would be the longest mark on the
    screen, so finished rows are faded, and blocked ones too. Only the bar fades: words that are
    still to be read keep 4.5:1. Every way in to the app offers the next task with a
    button that starts it, and that button looks the same everywhere. (Wathan and Schoger)
13. **The words set the size, the picture fills it.** The dashboard's opening is as tall as its
    finding, its table and the next steps, and the figure takes the room beside them. The other
    way round the figure grew with the window and pushed the rest of the page off the screen. The
    finding stands at the left, where every other screen has its title. (Müller-Brockmann, Wathan
    and Schoger)
14. **What belongs together stays close.** On a wide screen a row of the tree stops growing: a
    name and its bar half a screen apart no longer read as one row. In a narrow one the details
    pane gives way before the names do. (Williams)
15. **What needs doing comes before what is over.** Under the opening come the tasks that need
    attention, this week, and the pace that the opening's finding rests on. Hours already studied
    come after that, and the cards about the past are folded into one, which still says what each
    of them found. In the same way Settings opens with what is changed often and ends with the
    storage. (Tidwell, Few)
    * *One page, one verdict.* The card of what needs attention counts a project as behind by the same rule as the headline. It looked at single tasks alone
      once, and said that all was well under a headline that said it was not. (Tufte)
16. **The largest words name the thing.** In the details pane that is the task, so the sections
    under it step back one size. A control stands beside what it changes: blocking a task beside
    its status, assigning the ticked sessions in the row above them, and only while there is
    something ticked. In Settings the name of a setting and what it does stand on the left and its
    control on the right, for all of them. (Wathan and Schoger, Norman)
    * *A look is chosen by looking.* Four swatches and five lines of text did not say what a skin is like, so Settings shows the dashboard
      of each, by day or by night. A tick says which one is worn, and not its frame alone. (Norman)
    * *Words are not buttons.* A label around several buttons presses the first of them: a click on the word "Theme" once changed
      the theme. Several buttons are a group, and `src/test/settings.test.ts` watches it.
    * *Plain words.* Settings says "projects and tasks" and "in this browser", not nodes, schema and IndexedDB. What only the desktop app
      can do is only shown there.
17. **Then look, and adjust until it is right.** Rules find faults. They do not finish a
    picture. (Gombrich)

### On a phone

The browser version is also opened on a phone. Up to 640px wide `src/phone.css` answers every skin; the desktop window stops at 900px and never gets there.

* *The menu lies under the thumb.* Six rooms with their names at the foot of the screen. While the clock runs, its place shows the time left. (Krug)
* *Nothing leaves by the right edge.* A row that does not fit takes a second line: the bar under the name in the Tree, the task under the session in the Inbox, the date under the project on the dashboard. What a phone leaves out of a row, the estimate, is in the details. (Tidwell)
* *The picture takes what is left.* On the timer the clock and its buttons come first, and the scene fills the rest of the screen. It is larger while the clock runs, when there is less to choose. (Rule 13)
* *A finger is not a pointer.* What is pressed often is 40px high. The bar of a task cannot be dragged in the Tree, where a finger that scrolls would change it: the percent is tapped, and dragged in the details. (Norman)

A place enters through type, colour and figures that carry data, never through a picture
that says nothing about the work. The exceptions are the bench in the Louvre's settings and the shelves in Kyoto's, where there is no
data to show: they are the table of contents of that page.

* **Louvre**: Garamond, and a wall in the red rooms, by day under the glass roof and in the dark theme by lamplight.
  * *A canvas on its way.* In Paris a project sails to the pier. Here it goes the way of a painting: a drawing in chalk, laid in
    with brown, then painted. That is how pictures were made, and it is the same three things the app knows about a
    project: what is still missing at the deadline, where the pace gets it by then, and what is done. Nothing had
    to be invented to tell them apart, and they differ in texture as well as in colour. (Baxandall, Norman)
  * *The picture is the chart.* A canvas is painted from the foot up, so its level is its percentage. All canvases have one size
    and hang on one line, so they compare by height. The edge is rough like a brush leaves it, but on average it lies exactly on
    the number; `src/test/figures.test.ts` measures it. The shells in the middle of the frame mark the half. (Tufte, Cleveland and
    McGill, Jones)
  * *The large one is all work together.* It shows the court with the pyramid. Before anything is done it is a bare chalk drawing, which
    is also what an empty dashboard shows.
  * *Ten pictures that hang there.* A project keeps its painting when the order of the wall changes. The canvases are simplified
    after works in the Louvre, and pointing at one names it. The Vermeer and the Hubert Robert were redrawn beside a photograph
    of the original, and both had been quite wrong before that. The Chardin, the Friedrich, the Corot, the Ruisdael, the Géricault and
    the Bosschaert follow written descriptions of what stands where, not a photograph. For the Vernet only the motifs are confirmed, not
    their places. The arch of the Bosschaert is upright in the original and is widened here to fit the frame. (Edwards)
  * *Ten is the limit, and it fits.* The dashboard and the plan show ten open projects, and there are ten paintings and ten
    colours before one comes back. One row of nine or ten would be stamps, so from nine on they hang in two rows of five
    beside the table, as pictures hung above each other in the Salon. (Tufte)
  * *One light in every picture.* Each canvas has one source, the sun, the moon, a window or a fire, and what it lights, which way the shadows
    fall and what shines on the water follows from there. (Edwards)
  * *Less in chalk than in paint.* Glints, streaks of evening light and shadows on the grass come with the colour. In the drawing
    they would only cross out what it shows. (Edwards)
  * *Words on the wall.* The finding stands left of the pictures like the text at the entrance of a room, and each project has a card
    under its canvas. The words are cream or gold, never red or green on the red. Past its deadline a project gets a filled
    cream label, the only one on the wall. (Bertin, Pastoureau)
  * *Everybody has their back to you.* Six visitors and a copyist with an easel, one of them so near that the edge cuts them off. They look at
    what you look at, stand for nothing, and never move. The floor they stand on is
    oak in herringbone, laid flat first and then seen from their height, so its rows get shorter towards the wall and run to one point. (Poore, Edwards)
  * *Sheets from the drawing cabinet.* The cards below are cream paper in a mount with one gilt line. What is planned for the week is
    hatched in chalk and what is studied is painted over it, so the page keeps one language from top to bottom. (Alexander, Williams)
  * *One walk through the house.* The menu is the route: a gilt dotted line from room to room, and every item says which room
    it is. Each room shows the data of its own screen, beside or above the list that says the same in words, so nobody
    has to read a picture to use the app. The way is the same for every visit, and a room is known by its colour before
    a word is read: paper, limestone, grey green, blue grey, red, oak. (Tidwell, Norman, Alexander)
    * *Tree, the plan.* What a visitor gets at the entrance. Every open project is a wing, every task under it a room as wide as it
      counts in the project, coloured as far as it is done, so the colour in a wing covers the percent of the project whichever
      way it adds up. A dotted line leads from the pyramid to the task that is open, or else to the next one, and a wall has a
      door only where the line goes through it. A colour is the same in the plan and in the list. The rooms carry no names, which were cut
      short in most of them: pointing at one names it beside its project and lights up its row. A project with more than seven tasks
      keeps rooms only for the three that matter now: the next or open one, what is begun, what comes after. What is done is one hall before them, the
      rest one hall after them, with stubs where the walls would be. The plan scrolls away
      with the list and stays out of a low window. (Tufte, Bertin)
    * *Focus, the stairs.* The Daru staircase has twenty steps here, five percent each, and the Winged Victory stands where the work is
      done. The first six tasks of the list climb it in the colour of their project. This is the one place where people stand for something, so each has
      a label, and the label of the task to do next is the only one in the house red. Who is still under five percent has not climbed anything yet and
      waits in line at the foot. No two lines between people and labels ever cross, or you could not tell whose label it is. A narrow window keeps the list alone. (Bertin, Simon)
    * *Timer, the studio.* The project's own canvas on the easel, painted as far as this session is. A new session starts from bare chalk again. In
      a cycle the brown reaches as far as the running round. The painter stands on a ladder and goes up with the work, so the tip of the brush is where the paint
      ends. By day the window throws its panes on the floor. In the dark theme there is a moon outside, and the light comes from the lamp over the picture. The picture is larger than the clock on purpose: whoever is studying should not
      watch a clock. (Edwards)
    * *Inbox, the store.* A session without a task is a canvas with its face to the wall: nobody knows yet what it shows. It is as wide as it was
      long in time, and its bars, wedges and tacks stay the same size, as on a real one. The newest twelve stand there, the table under them has all. A click pulls one forward and ticks its row. An
      empty store is the goal. (Norman)
    * *Dashboard, the red room and the green room.* Finished projects leave the red wall and hang whole in a green room at the end of the page, with
      a brass plate that has the date and the hours. They come last because they are over (rule 15), but they are not thrown away.
      Pointing at a bar of the study time names what is in it from the top down, as it is stacked, and leaves out what is not.
    * *Settings, the workshop.* A tool for every section, and a click goes there. The page is three screens long and had no way to jump.
    * *One painting for life.* A project gets its picture when it is made and keeps it on the easel, on the red wall and in the green room.
      New projects never change the pictures of the others.
    * *What it was drawn from.* The statue was traced from two photographs on Wikimedia Commons. The staircase, the plan, the store, the studio
      and the workshop are from general knowledge and simplified; they are not a survey of the building. (Edwards)
  * *Priority in slate.* The house is red already, so an order drawn in reds would hide a missed
    deadline. It runs from light to dark in the grey of the roofs. (Bertin, Pastoureau)
* **Kyoto**: the city as a woodblock print, by day and by night.
  * *A print, not a painting and not gold.* Several styles were drawn, a painted one among them. The print won because its
    flat inks and firm outlines leave room for words and stay readable when small. The series on the signs, "famous places of Kyoto", is the name
    Hiroshige gave to his prints of the city.
  * *One blue leads.* Prussian blue is the sky, the menu's cloth, the frame and the buttons. Around it stand straw, moss and
    the orange of the maples, and every ink has less strength than it could have. The strongest contrast is blue against warm paper, so a button is
    the first thing to be seen. (Itten, Albers)
  * *What makes it look printed.* The sky is darkest at its upper edge and fades down, as a printer wipes the ink off the
    block by hand. Lines swell and thin, each ink lies a little beside its line, and each has its own grain. The hills far away have no
    outline. A pine or a maple stands large and cut off at the edge, with the view behind it. The fade and the cut-off trees are described
    by museums (see below); the hills without outline are our own judgement.
  * *The words stand on the picture.* Clouds lay under them once, as on a folding screen, and hid the season. Without them the picture has to leave
    room: the upper half is sky and far hills, trees and birds keep clear of the words, and the small words are as dark as the large ones.
    Later the picture became 18 percent taller and everything in it grew by as much, because beside the words the city was small.
    That moved things under the words and the buttons, so the weeping cherry became smaller, the geese fly above the share of all work, and the two signs stand clear of the headline.
    The pagoda stands in the middle. Where that is too near to the headline it moves to the right, and the headline stays in the sky. The picture goes above the words only where the two no longer fit side by side.
  * *The next step is a street lantern, in every size of the window.* It was a list of three with three equal buttons, in the sky of a wide window and below everything in a smaller one, where nobody saw it.
    Now a paper lantern stands at the lower edge of the picture, close to us and cut off by the frame, and beside it one task in large words and one large button. The two after it are small, start with a click, and say so when they are late.
    For a few hours only small windows had it. The same three tasks then had two designs, and one jumped into the other while the window was pulled wider. So the lantern, the height of the picture and the place of the pagoda now follow one rule in all sizes.
    The lantern says 次, next. While the clock runs it says 今, now, with the time and the way to the timer. When nothing waits it is not lit. In winter snow lies on its roof.
    It has four flat inks and lines, and no glow: the words stand on plain paper, and the only other thing that is strong there is the button.
    The hills of an autumn night have inks of their own, in moonlight: turned down like all the others, their ochre was mud.
  * *A project is an avenue.* The avenues of the old city are numbered from north to south, from Ichijo to Jujo, which makes ten, as many as the
    table shows. All have one length, so they compare by position. The done part lies in clear view with its people, mist lies over what the pace still reaches by the
    deadline, and a cloud hides what is missing then. The festival float stands where the work is, and only the cloth
    on the houses and the float has the project's colour. (Tufte, Bertin, Cleveland and McGill)
    By night the three parts are three steps of light, or they ran into one another: the done houses are lit, the ones to come are only lines, and what is missing is black. (Itten)
  * *The pagoda is all work together.* It is printed in colour from the foot up to the share that is done, and above that only its outline is there. As
    with the tower of Paris the height counts, read against a line with its number. (Tufte)
    The number is on a board at the end of that line and goes up with it. Beside the next steps it seemed to belong to them. (Williams)
  * *One town house, one room for each screen.* The menu is its wooden front, and every item says where it leads. (Tidwell, Norman)
    * *Tree, the chest.* Stairs and drawers in one. A step is a project, a drawer a task, as wide as it counts and dyed as far as
      it is done. The framed drawer is the open task, or else the next one. The drawers carry no names, which covered the colour and were
      cut short in narrow ones: pointing at a drawer lights up its row and its bar in the list below, and names it above the chest. (Tufte)
      They have no handles, and the corner plates no rings: a dark plate over a pale ring, repeated, was a row of eyes looking out.
      A project with more than seven tasks is a step as wide as the chest, at its foot, so that its drawers can be pointed at, as long as the chest stays four rows high.
    * *Focus, the garden path.* Twenty stones from the gate to the tea house, five percent each. The first six tasks hang there as lanterns, and the
      lit one is what to do next. The labels open like a fan, so no post crosses one; `src/test/kyoto.test.ts` checks it. (Bertin)
    * *Timer, the stone garden.* The session rakes the gravel. In a cycle faint lines go on as far as the running round will get. At night the gardener
      carries an oil lamp, so the light is where the work is. It is
      quieter than the clock on purpose. (Edwards)
    * *The forge, kept and not shown.* It was the timer on an autumn night until the ghost parade took its place. A smith and a fox spirit beat a sword together, as in the old play Kokaji. The session draws the steel
      out from a short thick bar to a blade. That is a small difference, so the number stands beside it. The scene is drawn flat, in the blues of the night, and one
      thing in it is bright: the hot steel, where the hammers land. What a smith would look for is right: the far end is hot and the tongs hold the
      cold one, the block is plain iron, the fire is next to him with the bellows behind it. Her shadow on the wall is a fox.
      His side is open to the evening that the tray is set for, with a harvest moon, geese, a maple and pampas grass: a forge needs a way out for smoke and heat. It had a window
      with paper in it, which would not have lasted a day beside the sparks. The wall behind her stays, because without it her shadow has nothing to fall on. So he sits
      before the ordinary night and she before the wall that gives her away, with the post between them. The night has a third of the width and the wall the rest: half and half, neither side led. The moon is dimmer than the steel.
      The hearth has the bellows on one side and the anvil on the other, and stands clear of the wooden post and of his hands.
    * *One blow in six seconds.* She rests with the hammer on the floor and for three seconds only the fire moves. Then she lifts it up at her side, the small hammer shows the place, the
      large one falls flat on the steel, the sparks fly low and wide and across nobody's face, and she sets it down again. The steel gets longer under the hammer and at no other time. It used to hang over her head all the time she waited, in a break
      too, and nobody holds a sledge like that. The hammer goes round one way, and the smith draws his own back while it passes. They strike while the clock runs, and when it stops they finish the blow: a hammer in the air cannot be on the floor a moment later. In a break, in a pause and for whoever has asked the system for less motion the picture is still. (Edwards)
    * *At the end there is a sword.* After the last blow, and once the question about the task is answered, the hot steel goes and the sword comes up in its place, in two seconds and without a flash. Then the hot steel gives no more light, so the wall and the two of them get darker, and the blade is the brightest thing in the room; before, the moon and her
      tails were. It stands on the block with its point to the ceiling, the hammer is on the floor and nobody strikes, also when a count-up runs on past its
      goal. The picture stays after the clock has stopped, until the next session begins: it used to jump back to a cold start in the moment of success. (Norman)
      A count-up that ends before its goal stays at the share it reached, in every skin. It was work too, and an empty picture would say there had been none.
      A countdown now has a break of five minutes after it, and all skins keep the finished picture through it. The bell says stop, and the picture is what there is to look at while you do.
    * *Timer on an autumn night, the ghost parade.* Old household things that came to life walk past in the night, as in the picture scrolls of the hundred ghosts. The session is the way up the hill: there are nineteen places on it, and with every step
      everybody goes one on. So the share can be read off the first of them, and between two steps nothing moves. The places are worked out from the way: no two are so near that one ghost would cover another, not across a bend either, and a stone lantern stands only where nobody
      does. The hill stays dark and blue. Seven maples are all the autumn there is, and they are placed: a large one between the two who watch, a pair at each bend, two small ones by the shrine. They get smaller up the hill and lead the eye to the goal. A wood full of
      maples was tried, and it was louder than the parade. They light up as the first comes by, with a lantern of stone here and there. (Arnheim, Gombrich)
    * *The two sit on a mat.* They used to hide behind a maple bush, which looked like a heap of leaves they sat in. On the mat both are whole, and it is an evening out, like the dumplings on the veranda.
    * *One is always late.* At the goal the shrine is lit, the others hurry in, and an umbrella on one leg comes running after them. They walk along the way and turn round at a bend like figures of paper. They need two and a half seconds for a place, and in a session of 50 minutes that happens every
      two and a half minutes. Held still, or with less motion, they are at the next place without walking.
    * *Timer on a summer night, the river festival.* The same two have the night off. They sit on a deck over the river with things from the stalls, and the session opens
      one firework after the other, each in its own colour and with its light on the water: small and plain ones low in the sky first, then the higher and rarer. The middle stays empty until
      the goal. Then a rocket climbs into it, and the largest opens in front of whoever got there and hangs down like a willow. It waits until the
      question about the task is answered. One more rocket brings the first firework at the start. Both take two seconds, as rockets do: once they stood for a share of the session and hung in the air for minutes.
      Minutes added to a session close no firework again and make no steel shorter, only the number goes back. Nothing moves in between, because fireworks that went off all the time would pull the eye from the work. She has three tails in both scenes: seen from behind they are
      still three clear shapes, and more of them ran together. (Arnheim, Edwards)
    * *Timer on a spring night, the pond.* The smith lights the lanterns along a temple pond, and the fox spirit holds the light for him. There are five, one for every fifth of the session, so the
      row says how far it is without a number. The light goes on through the weeping cherry strand by strand, from the lanterns that burn to those that do not, and never back. At the goal her own lantern hangs from
      a bough, and the two sit under it with tea and a stand of dango. In the water she is a fox: whoever looks twice finds it.
      The tree follows Ruskin: its wood gets thinner where it divides and not in between, and the lowest boughs bend back the most.
    * *The water moves, and everything that moves has one button.* Three sheets of current with petals on them pass at different speeds, the near one fastest. The reflection swings behind two sets of
      lenses that go against each other, and four boughs lean by less than a degree. The petals on the water gather while the work goes on. All of it stops where it is with *still*, together with the falling petals.
      Petals fall behind the two, so none crosses a face.
    * *The cat.* He is drawn after a real one, for his manner and not as a portrait: unimpressed, very large ears, a blaze that is not in the middle, a silver paw on his collar.
      Clean outlines and flat shapes made a sticker of him. Now every stroke is made of bristles that run dry, the colour lies a little off the line, and his head is turned, so he sits in the prints around him.
      He is small and stays clear of the tray and the label. He does one thing for as long as the work goes on, stirs for four seconds in every thirteen, and rests in between, because what moves beside the work pulls the eye.
      In those rests there is no animation at all: one that only waits cost a third of a processor core. The button that holds the petals holds him too, and so it stands on the timer in every season.
      The end of a night waits for the question about the task, and so does his.
    * *Timer on a winter night, the round window.* We sit in a dark room with a kettle and two empty cushions, and look out through a round window, as in the temple Genko-an.
      Outside the same two build a rooster and a fox of snow, side by side. The rooster is him, with his cap and his hammer, and the fox is her. At the goal they come in from the cold and drink tea in front of what they made: first the garden is
      empty, then they sit in the room, so there are never four of them. The end is the one moment in which the room changes, so nothing has to flash. (Norman)
    * *A thing is built from the ground up, and somebody builds it.* Before the clock starts nothing stands there but a heap of canes. The frame is up at 40 percent, and the heap gets smaller by what
      stands. Then comes the snow, and a part is packed whole before the next one begins: body, head, ears and wings, tails. The faces come at 85 percent, the cap and the bib at 90, the bib of the fox
      at 95. In every step the hands of the two are on the part that is new, and what they need for it, the basket with snow or the brush, is with them. In the first version the snow rose like water in a glass, and
      ears, face and red marks were there all at once. Minutes added to a running session take back nothing that stands.
    * *The pair leads, and the view behind it helps.* A garden wall, the town, a pagoda and a wooded hill, each layer calmer than the one before it. The wall is dark, so that the snow stands out. The windows
      of the town light up with the session, but behind the bamboo only once the snow has covered it. In the drafts the hill carried the large character of Mount Daimonji: it was
      the only sign in the picture, and the eye went there and not to the pair. (Arnheim)
    * *Twenty steps, and still in between.* A new step comes up in less than two seconds over the one before it, which stays until the new one is there. Each is a file of its own that loads one step ahead, so the first look costs the room alone.
    * *Inbox, the entrance.* A session without a task is a parcel in its wrapping cloth: nobody knows yet what is in it. It is as wide as it was long
      in time. An empty shelf is the goal. (Norman)
    * *Dashboard, the folding screen, and the stamp book under it.* Temples stamp a page for whoever has been there. A finished project
      leaves the city and gets a page, with its date and hours, and the next page is always free.
    * *Settings, the shelves.* One thing for every section, and a click goes there: a daruma for the targets, because it gets its second eye when a goal is reached; incense for
      the timer, because time was once sold by the stick.
  * *The pictures tell the time of year, and nothing else does.* By the date or as chosen in the settings, every season is a print of its own, with its
    own sky, hills, ground and flowers, and with what people do then: swallows and rice dumplings on sticks, dinner over the river with fireworks and the fire on the
    hill, geese and drying persimmons, roped pines and snow on every roof. A tray with the food of the season stands on the veranda, on the chest and in
    the entrance. No number depends on the season, and the words, the buttons and the project colours stay the same all year. What moves in the air is
    small and stays out of the way of the labels; the rows in the gravel stay readable, so leaves gather round the stones.
  * *Snow falls and petals drift.* Both were printed into the pictures and hung in the air. Now the prints of winter and spring have a clear air, and what falls is a layer over them: on the dashboard, in both
    gardens and outside the round window. Snow has three depths, the far one fine and slow, the near one larger and faster. A petal turns, and swings twice on its way down. It is slow, small and lies under the words,
    because it stands beside a clock for hours. (Edwards)
    It moves thirty times a second. In Safari and the Mac app it moves smoothly instead, because there a movement in steps is work for the processor and not for the graphics chip.
    Petals start at the height of the trees and not in the sky. Snow comes out from under the blind and is gone behind the edge of the veranda, and it stops at the frame of the round window.
    There it goes on at the goal and through the break. The two then sit in front of the window, so they lie over the snow as a picture of their own, or it would fall in the room. (Arnheim)
    It costs the page next to nothing: only the graphics chip works, thirty times a second and not sixty or more, and not at all while the picture is out of sight. Whoever has asked the system for less motion sees a
    print with still flakes, as before.
    A small button on each of these pictures holds the snow or the petals still where they are, because beside work even a slow movement can distract. They stay in the picture, and fall on from there. The button says
    which of the two it is, *falling* or *still*, and not "pause", which would be read as the timer's. It stands on a blind, a wall or some trees, clear of all words, and only while there is something to hold.
  * *The river lies on the ground.* It comes from behind a hill in two bends, thin and pale far away, wide and deep blue in front. Before, it started at a
    flat cut in front of the hill, widened fast and had lines from top to bottom, so it stood up like a slide. Short broken waves
    have replaced the lines. On the summer decks a walkway leads to the bank, and at night the poles and cords are pale, because in ink the lanterns hung on nothing.
  * *A place has its own logic.* A shrub grows out of the ground, stands clear of the river, the houses and the trunks, and keeps its place all year: azaleas in
    spring, hydrangeas in summer, colour in autumn, snow in winter. They were loose ovals that floated on the hills, moved with the season and were gone in
    winter. What lies further back is drawn first, and every tree stands on its hill. At night the swallows and gulls sleep, the geese are pale, white moonflowers open where
    the morning glories were, some people carry a lantern, and the maples no longer glow.
  * *Summer is the brightest day.* It was a shower for a day, with umbrellas and a grey sky, and nobody wants the best season to be the darkest. Now the
    sky is clear and turns white at the horizon, clouds tower over the hills, and the green is young and in full sun: the picture is lighter than the one of
    spring, and `src/test/kyoto.test.ts` keeps it so. People carry parasols of oiled paper, held straight up against the sun, as they do in
    a Japanese summer. Hydrangeas are to it what the cherry is to spring. One bush has one colour, and its heads leave room
    for the leaves.
  * *Fireworks on a summer's night.* They belong to summer in Japan, so no other season has them. On the dashboard they go up from the river and open between
    the pagoda and the decks, where the guests sit and look, and the water right below them gives back a little of the gold. The rocket climbs from the river beside the decks towards the other two. That is the one place where no word stands at any width: under the
    share of all work, beside the next steps. In the garden they open in the gap between two trees, and from the veranda they are seen over the wall. Every
    tree stands in front of them. They took the place of a cloud, and there are fewer fireflies than before, so that one thing leads. They do not move. (Hiroshige)
  * *Nothing grows in the river.* A hydrangea stood in its bend, because the large bushes were placed by hand and only the wild ones were checked. Now whatever grows,
    walks or stands on the ground is measured against the banks, and a place in the water stops the drawing. In a window that ends in the river
    the large tree at the right edge is left out.
  * *Red is a seal.* The menu, the buttons and the cards have no red, so a filled seal can only be a missed deadline. The stamps in the book have the colour of
    their project for the same reason. (Pastoureau)
  * *Two mixes of every project colour*, for paper and for the night. `src/test/design.test.ts` checks that each shows on its ground and carries the name of its avenue.
  * *Letters.* Headings in Noto Serif JP, whose strokes end like those of a brush, text in M PLUS 2. Both have the Vietnamese letters. The Japanese words
    are signs and nothing depends on them: everything they say stands beside them in English. (Bringhurst)
  * *What it was drawn from.* Written descriptions of the pagoda, the stone garden, the step chest, the town houses and the floats, and general knowledge.
    The places are simplified and moved together; it is not a map.
* **Paris**: zinc grey, with a fair day on the Seine painted on it like a printed poster. In the
  dark theme it is the evening of the same day.
  * *A quiet ground, one painted picture.* The page is the grey of the roofs, with a little of
    the blue in it, because plain grey next to blue looks dead. The strong colours are kept for what
    is painted or pressed: the poster, the menu, the timer's dial, buttons. A colour
    looks strongest beside a neutral one, so it needs less room. (Albers, Wathan and Schoger)
  * *A hen and a fox beside the tower.* They are friends, sit close together on the bank of the dashboard's river, she against his chest, and look up. They stand for nothing, like everybody on
    the bank, and are a little larger than life, or nobody would know them. On the timer they are the only company. They
    sit a step to the right of the tower's foot, and move along with it, because on the timer the tower grows with the window. They do not
    move otherwise, so they do not take your eye off the work.
  * *Calm, but not grey.* A clear sky with a few clouds, still water, no movement. In
    [an experiment on colour and emotion](https://pubmed.ncbi.nlm.nih.gov/7996122/) lighter colours were
    both more pleasant and less arousing, and blue, blue-green and green were among the
    most pleasant hues. A grey version was tried first and rejected.
  * *Two parts sky, one part water.* The oldest written rule for a landscape gives the sky about two
    thirds of the picture, or about one third, but not half of it. With three or four projects the
    split is exactly 2:1. More projects need more water, and then the sky keeps about 60 percent, because
    the picture has to fit a screen. The golden section was not used: the studies on whether people
    prefer it disagree. (Smith)
  * *The tower in the middle.* Off-centre is the usual advice, but in experiments a single object
    was liked best at the middle of its frame, and most clearly one that is symmetrical and
    faces you. So the tower has the middle, and what belongs to it stands on both sides. In a window that
    is too narrow for three columns it steps to the right. (Palmer, Arnheim)
  * *A counterweight for the headline.* A thing weighs more the farther it is from the middle and
    the more it stands alone. So the large cloud stands alone far out on the right, and so does the
    pier. On the left the sky is empty in a wide window, because a long headline reaches as far as the mast; in a
    narrow one, and on the timer, a small cloud stands there until the number climbs into its place. (Poore)
  * *Large and small together.* The trees stand in clumps, and stay low by the tower so that the sky shows
    through its arch. (Dow)
  * *The picture is the chart.* The tower is all work together, gold from the ground up to the
    share that is done. Its number stands at that height, left of the mast, and from 60% on its right, where
    the headline leaves the sky free. Each boat is one project. They all start from one line and the way
    to the pier is equally long for each, so they compare by position. The wake is as long as what is done, and a
    boat is read at its bow: the one that touches the pier is finished. The flag ahead is where the
    pace gets it by the deadline. The bridge that was here before filled its arches with water, and
    four areas are harder to compare than four positions. The tower at the foot of the menu is
    today against the daily target. The basin in the timer's clock is today too. (Tufte, Bertin, Cleveland and McGill)
  * *A few people, and only a few.* Without anyone the bank looked like a stage before the play. Painters have
    always put small figures and animals into a landscape to make it lived in, but one has to decide first
    whether the landscape leads or the figures do. Here the tower and the boats lead. So there are seven people, a dog, a cat
    and three birds, in tones the picture has already, about as high as a third of a lamp, and next to nothing of them is left when you
    blur the picture. A version with 35 people was tried and was only noise at the foot of the tower. We look at people
    before anything else, so they show no face up close: the one near you, with the cat, sits with the back to you
    and looks at your boats, as you do. Nobody is on the water, where everything is a project, and nobody moves. The timer
    has no people, only the hen and the fox. (Poore)
  * *A large tower and a small clock.* On the timer the same view fills a window as high as the screen, and the
    clock with its buttons is small beside it. A running clock draws the eye again and again and says
    little; how far the tower is gold can be seen from across the room. It is lit up to the goal of a count-up, through
    the minutes of a single countdown, and through all rounds of a cycle, with the share written at the line. There are
    no boats on this river, because it is about one session.
  * *Water has no colour of its own to spare.* Still water is a mirror, so its colour comes from the sky. Where you look
    across it, at the far bank, it mirrors most: there it is the blue of the sky, with the warm horizon and the
    trees upside down in it. Where you look down into it, at the near bank, it shows its own green.
    It is darker than the sky throughout, as a reflection is. An even petrol tone was there before, which was nowhere in the sky
    above it, and a plain strong blue was tried and was too loud. People like the blues of clear skies and clean
    water, and dislike murky browns. (Minnaert, Gurney, Palmer and Schloss)
  * *White words on the river.* The water is deep enough for white text in either theme, and the names
    and numbers stand clear of the wakes. The light on the water lies only under the wakes, where no word stands.
    Sails and flags have a cream edge, because no single tone of ten projects shows on every water.
  * *Projects in ink.* A project keeps its hue but not its full strength, so that none outshines the
    tower. There are two mixes, light ones on the river and at night and
    dark ones on the zinc and in the morning sky, since one tone cannot show on both. New projects get their colours in
    a fixed order, and any two that follow each other stay apart for a colour-blind reader too.
    `src/test/design.test.ts` checks that every tone shows on its ground. The stored colour is
    never changed. (Albers, Itten)
  * *One warm light.* The gold of the towers, with the glow of the horizon behind them, and the water marks
    in the timer. The blossom of the cherries is paler than either. In the evening
    the lamps on the bank and a lantern at the end of each line on the pier are lit in the same gold, but small
    and always the same, so the tower stays the brightest thing and the only one that changes. By day the same lamps stand there unlit. Their light on the water ends above the first number. (Müller-Brockmann)
  * *Red once.* The only red in this skin is a project past its deadline, on the dashboard.
    Late tasks, short projections and warnings are amber, and a late one is filled in so that it
    does not look like one due tomorrow. Deleting is plain ink, and priority
    stays in one blue, because it is an order, with one step out of it: an emergency is a warm coral with a brown letter. It was a bright blue first, and was lost among
    blue buttons, blue rows and blue projects, and then vermilion, which was an alarm on a list one looks at all day. A project can still be given
    red by hand. (Pastoureau, Bertin)
  * *A way through the menu.* The menu is the deepest blue of the picture and keeps its place in both
    themes. The open screen is an arch cut through to the page, on the dashboard to the sky.
    (Müller-Brockmann)
  * *A French letter.* Headings are narrow and tall like poster lettering, set in
    [Bricolage Grotesque](https://ateliertriay.github.io/bricolage/), drawn in France with
    Roger Excoffon's Antique Olive in mind. It has the Vietnamese letters. (Bringhurst)
  * *The tree is a map of the Métro.* The tree is the screen that is used most, and it was a table that could have been
    anywhere. A project is a line in its colour, a task a station on it, a group a branch, so the line shows what belongs
    together. It stands where a row had a handle, an arrow and a dot, so there is less on a row than before. A tick is
    a finished station, a broken ring a blocked one, the wide ring the task to do next. (Williams, Norman)
  * *Beautiful, but not rich.* This skin is for people who like it calm. Priority is one letter wherever it is shown and in the
    details pane where it is set. The menu on a row has the words beside the letters, and pointing at a letter names it. Whole words, ten of
    them, came before the names, and a project does not repeat the priority of a task that is listed
    under it. Percentages are whole; the details pane has the decimal. (Wathan and Schoger)
    * *Colour and form say the same order.* Low is a bare letter, medium an outline, high a pale square, urgent a full one, and an emergency one
      in coral. All squares are of one size, so they stand in line. An urgent task was a paler blue than a high one in the dark theme, and only an outline on a closed project, so it looked like less.
      What a closed project has from a task below it is as strong as on the task, and in italics like its deadline. `src/test/design.test.ts` measures the order. (Bertin)
  * *Nothing above the list.* A map stood there, with every open project as a line from the Arc de Triomphe. The rows under it already had
    the same percentages as bars, and the arch drew the eye before the first task did. Without it the list starts at the top, and the strongest thing on
    the screen is the task that cannot wait. (Tufte, Wathan and Schoger)
  * *One line for the deadlines.* Focus has the tasks in the order to do them, and a list in that order cannot show which days are full.
    So above that list runs the strip that hangs over the doors of a carriage: a station is a day, as far along as it is away. A departure
    board, a street with a house for each day and a poster with one task were drawn beside it. The board and the poster gave up
    part of the list, and the street was as rich as the Louvre. (Tufte, Few)
    * *Each ring is one task.* Tasks due on one day change there, a ring for each, and from four on the last ring stands for the rest.
      Names never touch. The next task always keeps its name, and another that has no room leaves its ring, which tells it when pointed at.
    * *Late is one place.* Everything overdue waits on a broken stretch before today. How late it is stands in the list, and does not change that it comes first.
    * *The line is no project.* It has the blue of the skin, and the colours are left to the rings. `src/test/dueLine.test.ts` measures the distances.
    * *A sum, not a count.* The header sets the hours of work due in seven days against the hours meant for them, and is amber
      once they do not fit. (Few)
  * *The inbox reminds you.* An old session is hard to sort because you have to remember it, not because it takes a click. So each day with
    something to sort is a row from morning to evening, with all that was done on it, and a session without a task is a gap in a dashed line.
    One question at a time without the days, a list with a guess in every row and a map to click on were drawn beside it. The question
    hid what came before and after, the list made it easy to agree to a wrong guess, and the map was larger than the job. (Norman)
    * *Three answers with their reasons.* They are the tasks worked on closest to the session, and each says how close. The question goes on to the next
      session by itself, and a wrong answer has its way back beside it. The rounds of one cycle are asked about once, as the timer does.
    * *A typed time is not a clock time.* An entry made by hand is drawn pale, with its length right and its place as it was typed, and it counts as an answer for
      its day and not for its hour. `src/test/days.test.ts` measures the blocks and that no two names touch.
    * *The list stays.* It is one click away, for many sessions at once and for notes, and it is what a narrow window shows.
  * *Space instead of boxes.* Cards have no frame, only a strip of metal on top. (Wathan and
    Schoger)
* **Vietnam**: gouache, flowers by day and lanterns by night. It took the place of two older skins, Ha Long Bay in lacquer and Vietnam in silk
  embroidery, and of Mont-Saint-Michel before them.
  * *Things you can count.* Each picture has a fixed number of bunches, lanterns or flowers, and as many are open as the share that is done. Nothing is
    cut in half and nothing is dimmed to say "partly", so a look is enough and the number beside it says the same exactly. The last one waits for
    100%. `src/test/figures.test.ts` checks the counts. (Tufte, Norman)
  * *What is not done is a gap.* On the bicycle of a project the baskets fill first, up to 60%, and then the pile grows to its top at 100%. Closed bunches in the
    gaps made a project at 43% look as full as a finished one, and beside green flowers nobody could tell them apart. (Tufte, Gombrich)
  * *Day and night are two places.* A dark version of a sunny picture is only a worse picture. By day it is a yellow wall in the sun, the sea at the
    Hai Van pass and the flowers of Da Lat; by night it is water with light on it. There are no lanterns by day. (Albers)
  * *Light comes from what is done.* At night the river is dark until the first lantern burns, and each one throws its share of light on the water.
    The strongest contrast in the picture is therefore the progress. (Itten, Arnheim)
  * *A brush, not a filter.* Every stroke is laid by itself, with a dry edge and a tone of its own. Shadows are plain shapes in violet and ochre. There is no
    glow, no gloss and no gradient, and few things on each screen, none of them stamped twice. (Edwards, Jones)
  * *A flower in any colour.* The bunches and lilies of a project were painted once without a colour, and the app lays the project's own under
    the paint. Comparing two projects is what the bars in the table are for, all on one scale: full for done, pale to where the pace gets by the
    deadline. (Cleveland and McGill)
  * *The words have a ground of their own.* On the dashboard they stand on the white wash of the wall by day and on the shore by night, never on the picture.
    Where the window is too narrow for both, the picture goes under them. (Few)
  * *One country, one place for each screen.*
    * *Focus, the road over the pass.* The first five tasks, each a motorbike with a load of its own, as far along as the task is done. (Bertin)
    * *Timer, the bicycle and the boat.* One of 25 for each 4%, large enough to read from across the room, so nobody has to watch the clock. (Edwards)
    * *Inbox, what nobody has fetched.* Buckets of flowers on the porch, or basket boats still out in the bay. The longer the session, the larger. An
      empty porch or bay is the goal. (Norman)
    * *The menu, today.* Eight bunches in a basket or eight lanterns in a boat, an eighth of the daily target each.
    * *Tree and Settings* are for working in a list, so they get the wash alone and one corner of flowers or palm. (Few, Williams)
  * *One red.* The room you are in is a brush stroke in red. Trouble is red words. (Pastoureau)
  * *Letters.* Headings in Paytone One, round and heavy like a painted shop sign, text in Be Vietnam Pro. Both carry all Vietnamese marks. (Lupton)
  * *What it was drawn from.* General knowledge of the places. No photograph was traced, so look before relying on a detail of them.

## Books and what was read about them

| Book | Read |
|---|---|
| Robert Bringhurst, *The Elements of Typographic Style* | [Web Typography on the measure](https://webtypography.net/2.1.2), [The typographic scale](https://spencermortensen.com/articles/typographic-scale) |
| Josef Müller-Brockmann, *Grid Systems in Graphic Design* | [excerpt on the grid as an aid](https://openlab.citytech.cuny.edu/langecomd3504fa2019/files/2018/10/MullerBrockmann_Grid_Des-Phil.pdf), [Grid (graphic design)](https://en.wikipedia.org/wiki/Grid_(graphic_design)) |
| Edward Tufte, *The Visual Display of Quantitative Information* | [course notes](https://faculty.cc.gatech.edu/~stasko/7450/16/Notes/tufte.pdf), [Pew on small multiples](https://www.pewresearch.org/decoded/2018/12/20/how-pew-research-center-uses-small-multiple-charts/) |
| Jacques Bertin, *Semiology of Graphics* | [guide to the visual variables](https://axismaps.com/guide/visual-variables), [sample chapter](https://www.esri.com/content/dam/esrisites/en-us/esri-press/pdfs/semiology-graphics-diagrams-networks-maps-sample-chapter.pdf) |
| Josef Albers, *Interaction of Color* | [The Marginalian](https://www.themarginalian.org/2013/08/16/interaction-of-color-josef-albers-50th-anniversary/), [paper on equal light intensity](https://freight.cargo.site/m/J1982316801388576109994382215020/Nader-Sadoughi-AIC2024-Paper.pdf) |
| Michel Pastoureau, *Blue: The History of a Color* | [publisher's page](https://press.princeton.edu/isbn/9780691251356), [review excerpt](https://muse.jhu.edu/article/46397) |
| John Berger, *Ways of Seeing* | [study notes](https://pzwiki.wdka.nl/mediadesign/John_Berger_-_Ways_of_Seeing), [overview](https://www.ebsco.com/research-starters/literature-and-writing/ways-seeing-john-berger) |
| Adam Wathan and Steve Schoger, *Refactoring UI* | [the authors' chapter on labels](https://www.refactoringui.com/previews/labels-are-a-last-resort), [book summary](https://sglavoie-github-io.pages.dev/posts/2023/09/09/book-summary-refactoring-ui/) |
| Edwards, McCloud, Norman, Krug, Williams, Lupton, Itten, Baxandall, Jones, Venturi, Cooper, Tidwell, Few, Arnheim, Kandinsky, Alexander, Simon, Wilkinson, and Gombrich's *The Sense of Order* | the reading list behind the Vietnam skin and rules 13 to 16. Used from general knowledge of their main ideas and not looked up for it, so check the book before quoting it |
| E. H. Gombrich, *The Story of Art* | [introduction, edited by the publisher](https://www.phaidon.com/blogs/phaidon-archive/phaidon-s-15-minute-art-lesson-the-point-and-pitfalls-of-art-by-e-h-gombrich) |
| John Thomas Smith, *Remarks on Rural Scenery* (1797) | [scan](https://ia800206.us.archive.org/13/items/remarksonruralsc00smit/remarksonruralsc00smit.pdf), [what he wrote on thirds](https://www.bhphotovideo.com/explora/photography/tips-and-solutions/who-wrote-the-rule-of-thirds). Read as passages in search results, not as a whole |
| Henry Rankin Poore, *Pictorial Composition and the Critical Judgment of Pictures* (1903) | [the chapters on balance and on the figure in landscape](https://www.gutenberg.org/files/26638/26638-h/26638-h.html). Read as passages in search results |
| Marcel Minnaert, *Light and Color in the Outdoors* | [passages on water, from a Stanford course](https://graphics.stanford.edu/courses/cs99d-99/AshleyRich/AshleyRich.html). Read as passages in search results |
| James Gurney, *Color and Light* | [the author on transparency](https://gurneyjourney.blogspot.com/2008/03/transparency-of-water.html), [and on reflections](https://gurneyjourney.blogspot.com/2007/12/water-reflections-part-1.html). Read as passages in search results |
| Stephen Palmer and Karen Schloss, *An ecological valence theory of human color preference* (2010) | [the paper](https://pmc.ncbi.nlm.nih.gov/articles/PMC2889342), read as a summary |
| Arthur Wesley Dow, *Composition* | [the chapter on landscape](https://www.gutenberg.org/files/45410/45410-h/45410-h.html). Read as passages in search results |

On a single object in a frame: [the Berkeley experiments on position](https://palmerlab.berkeley.edu/spatial.html) by Palmer and others, read as summaries. On the golden section: [a review of the studies](https://pmc.ncbi.nlm.nih.gov/articles/PMC3485848), read as a summary.
On small figures in a landscape: [staffage](https://en.wikipedia.org/wiki/Staffage). On looking at people first: [Fletcher-Watson and others (2008)](https://orca.cardiff.ac.uk/30809/1/Fletcher-Watson%202008.pdf), read as a summary.
On position against area: Cleveland and McGill, *Graphical Perception* (1984), used from general knowledge.
On Hiroshige's prints: [the British Museum's texts on his landscapes](https://www.britishmuseum.org/exhibitions/hiroshige-artist-open-road/hiroshige-large-print-guide), [the Brooklyn Museum on the large things cut off in front](https://artsandculture.google.com/story/hiroshige-s-one-hundred-famous-views-of-edo-brooklyn-museum/pgWRwzk-PQcA8A?hl=en), [JAANUS on the dark band at the upper edge](https://projects.mcah.columbia.edu/jaanus/node/3857). Read as passages in search results.
On screens of the city: [Views in and around Kyoto](https://emuseum.cornell.edu/objects/26902/rakuchurakugai-in-and-around-kyoto) at Cornell. On the avenues: [the capital's plan](https://jlit.hcommons.org/heian-capital/). On town houses: [their features](https://www.nippon.com/en/guide-to-japan/gu900011/). On the stone garden: [Ryoan-ji](https://www.worldhistory.org/Ryoanji/). All read as passages in search results.
