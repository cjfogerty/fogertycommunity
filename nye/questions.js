// Only mc.html loads this file, so answers never reach the TV or player phones.
// q = question, a = answer, ok = also accept, f = fun fact to read after, mc = private note for the MC
window.SHOW = {
  rounds: [
    { name: 'Side A', values: [100, 200, 300, 400, 500], drops: 1,
      intro: "Welcome to The Big Rewind, where we play the whole year back one question at a time. Side A is the hits: five categories, a hundred to five hundred points. Wait until I finish reading, because your buzzers stay asleep until I wake them.",
      cats: [
        { name: 'Pop Culture', c: [
          { q: 'Which Puerto Rican superstar headlined the Super Bowl LX halftime show?', a: 'Bad Bunny', ok: 'Benito', f: 'A couple really did get married on the field during the show.' },
          { q: 'Which pop superstar married Kansas City Chiefs tight end Travis Kelce in 2026?', a: 'Taylor Swift', f: 'The sign outside the venue read "JUST&T MARRIED!" Hold on to your wedding trivia, you may need it later.' },
          { q: 'Miranda Priestly returned to theaters in which long-awaited sequel?', a: 'The Devil Wears Prada 2', f: 'It made nearly 700 million dollars worldwide.' },
          { q: 'Which Canadian star headlined Coachella by singing along to his own old YouTube videos?', a: 'Justin Bieber', f: 'Fans called it Bieberchella. It was his first major live show in four years.' },
          { q: 'Which video game sequel finally arrived in November after a 13-year wait?', a: 'Grand Theft Auto VI', ok: 'GTA 6', f: 'It set the record for the biggest entertainment launch ever.' } ] },
        { name: 'Sports', c: [
          { q: "Which American won Olympic gold in women's figure skating at the 2026 Winter Games?", a: 'Alysa Liu', f: 'Her famous halo-ring hair was done by a St. Louis stylist, Kelsey Miller.' },
          { q: 'Which team won its first NBA championship since 1973?', a: 'New York Knicks', f: 'They also won the NBA Cup, the first team to take both in one season.' },
          { q: "Which country won the 2026 men's World Cup?", a: 'Spain', f: 'They beat defending champion Argentina 1-0 in extra time.' },
          { q: 'Which baseball team won the first World Series title in its history?', a: 'Milwaukee Brewers', f: 'They swept the two-time defending champion Dodgers on the way there.' },
          { q: 'Which WNBA expansion team won the championship in only its second season?', a: 'Golden State Valkyries', ok: 'Valkyries', f: 'They won Game 7 on Halloween night. No expansion team in the league has done it faster.' } ] },
        { name: 'Internet Famous', c: [
          { q: 'What was the name of the baby macaque who won hearts by clinging to an IKEA stuffed orangutan?', a: 'Punch', ok: 'Punch-kun, Panchi', f: 'The plush sold out in stores around the world.', mc: 'Punch died in December. Keep this one sweet, and skip the jokes.' },
          { q: "Whose minimalist '90s style came roaring back thanks to the TV series Love Story?", a: 'Carolyn Bessette-Kennedy', ok: 'Carolyn Bessette', f: 'Slip dresses, headbands and not one visible logo.' },
          { q: "Which Norwegian soccer star became the internet's favorite Viking during the World Cup?", a: 'Erling Haaland', f: 'In August he buzzed off the famous hair and said Vikings go short as well.' },
          { q: 'Which Miami Heat player stunned everyone by scoring 83 points in one game?', a: 'Bam Adebayo', ok: 'Bam', f: 'His previous career high was 41. He passed that by halftime.' },
          { q: 'Early this year, everyone online got nostalgic for one specific year. Which one?', a: '2016', f: 'The line was "2026 is the new 2016." Yes, that was ten years ago. Sorry.' } ] },
        { name: 'Big Headlines', c: [
          { q: 'How many years of independence did the United States celebrate in 2026?', a: '250', f: 'The fancy word is semiquincentennial. Bonus applause for anyone who can say it now.' },
          { q: "NASA's Artemis II carried astronauts around what?", a: 'The Moon', f: 'The first people to make that trip in more than half a century.' },
          { q: 'Which country hosted the 2026 Winter Olympics?', a: 'Italy', ok: 'Milan and Cortina', f: 'The Games were shared between Milan and Cortina.' },
          { q: 'Name all three countries that hosted the 2026 World Cup.', a: 'United States, Canada and Mexico', f: 'The first World Cup with three hosts.', mc: 'They need all three.' },
          { q: 'How many teams played in the newly expanded World Cup?', a: '48', f: 'Up from 32 last time.' } ] },
        { name: 'At the Movies', c: [
          { q: 'Woody and Buzz came back this summer in which numbered sequel?', a: 'Toy Story 5', ok: 'Five', f: 'It passed a billion dollars worldwide.' },
          { q: "Which ancient Greek hero spends Christopher Nolan's 2026 epic trying to get home?", a: 'Odysseus', ok: 'Ulysses', f: 'The Odyssey made about 1.8 billion dollars.' },
          { q: 'Which superhero starred in the highest-grossing movie of the year?', a: 'Spider-Man', ok: 'Spider-Man: Brand New Day', f: 'Brand New Day made around 2.5 billion dollars.' },
          { q: 'Which Avengers movie arrived in December and blew past a billion dollars?', a: 'Avengers: Doomsday', ok: 'Doomsday', f: 'It is third for the year, and still in theaters.' },
          { q: "Which movie, titled with only its subject's first name, became the highest-grossing biopic ever?", a: 'Michael', ok: 'The Michael Jackson movie', f: 'It passed Oppenheimer to take the record.' } ] }
      ] },
    { name: 'Side B', values: [200, 400, 600, 800, 1000], drops: 2,
      intro: "Flip the tape. On Side B, points are doubled, questions are harder, and there are two Confetti Drops hiding on the board. If you paid attention during Side A, some of that will help you now.",
      cats: [
        { name: 'Words of the Year', c: [
          { q: "Cambridge's word of the year is a five-letter word for what you are, and what a chatbot isn't.", a: 'Human', f: 'People started looking for ways to label things made by actual people.' },
          { q: 'Dictionary.com picked which slang ending, which means taking something to its absolute limit?', a: 'Maxxing', ok: '-maxxing, looksmaxxing', f: 'Tonight we are snackmaxxing.' },
          { q: "Merriam-Webster chose which six-letter word for the power to make your own choices?", a: 'Agency', f: "Last year's pick was slop, so things are looking up." },
          { q: 'Collins chose which slang word for completely outclassing someone, usually in looks?', a: 'Mogging', ok: 'Mog, mogged', f: 'The team in the lead is currently mogging everyone else.' },
          { q: 'Oxford mashed two words together to name AI-made junk that pushes an agenda. What is the word?', a: 'Slopaganda', f: 'Slop plus propaganda.' } ] },
        { name: 'Extra Innings', c: [
          { q: 'Which team beat the Patriots to win Super Bowl LX?', a: 'Seattle Seahawks', f: 'The final was 29-13.' },
          { q: "Which Knicks star scored 45 in the title-clinching game and was named Finals MVP?", a: 'Jalen Brunson', f: 'His dad, Rick, is on the coaching staff.' },
          { q: 'Which team did the Brewers beat in the World Series?', a: 'Tampa Bay Rays', f: 'Milwaukee won it in five games.' },
          { q: 'Which running back was named MVP of Super Bowl LX?', a: 'Kenneth Walker III', ok: 'Ken Walker', f: 'The first running back to win it in nearly thirty years.' },
          { q: 'Who scored the only goal of the World Cup final?', a: 'Ferran Torres', f: 'He came off the bench and scored in the 106th minute.' } ] },
        { name: 'To the Moon', c: [
          { q: 'Artemis II ended with a splashdown in which ocean?', a: 'Pacific', f: 'Just off San Diego, on April 10.' },
          { q: 'How many astronauts flew on Artemis II?', a: 'Four', f: 'Reid Wiseman, Victor Glover, Christina Koch and Jeremy Hansen.' },
          { q: 'Three of the crew were American. Which country sent the other one?', a: 'Canada', f: 'Jeremy Hansen, of the Canadian Space Agency.' },
          { q: 'Artemis II broke a distance record held since 1970 by which Apollo mission?', a: 'Apollo 13', f: 'Apollo 13 set it by accident, on the emergency route home.' },
          { q: 'What did the crew name their Orion spacecraft?', a: 'Integrity', f: 'They also suggested it as a name for a crater on the Moon.' } ] },
        { name: 'Wedding of the Year', c: [
          { q: 'Taylor and Travis were married inside which New York arena?', a: 'Madison Square Garden', ok: 'MSG', f: 'Yes, the same place the Knicks play.' },
          { q: "At that same wedding, who was the best man?", a: 'Jason Kelce', ok: "Travis's brother", f: "Taylor's brother Austin was the man of honor." },
          { q: 'Which comedian officiated the ceremony?', a: 'Adam Sandler', f: 'More than a thousand guests were reportedly invited.' },
          { q: 'Which French fashion house designed what both of them wore?', a: 'Dior', ok: 'Christian Dior', f: 'The designer was Jonathan Anderson.' },
          { q: 'What was the wedding date? Month and day.', a: 'July 3', f: "One day before the country's 250th birthday.", mc: 'They need the exact day.' } ] },
        { name: 'Name That Number', c: [
          { q: 'How many years did Knicks fans wait between championships?', a: '53', f: 'From 1973 to 2026. If you did the math from Side A, well played.' },
          { q: "Bam Adebayo's 83 is second all-time. How many points did Wilt Chamberlain score to hold first place?", a: '100', f: 'He did it in 1962.' },
          { q: 'How many goals did Erling Haaland score at the World Cup?', a: 'Seven', f: "It was Norway's first World Cup since 1998." },
          { q: 'How many matches were played in the 2026 World Cup?', a: '104', f: 'The last tournament had 64.', mc: 'Exact number only.' },
          { q: 'In billions of dollars, how much did Grand Theft Auto VI sell on its first day? Within half a billion counts.', a: '3.79 billion', ok: 'Anything from 3.3 to 4.3', f: "That beats any movie's opening day by a mile." } ] }
      ] }
  ],
  final: { cat: 'Halftime', q: 'Two music stars joined Bad Bunny to perform during the Super Bowl halftime show. Name them both.', a: 'Lady Gaga and Ricky Martin', ok: 'Gaga and Ricky. They need both names.', f: 'Gaga had headlined the halftime show herself back in 2017.',
    intro: "This is the Midnight Question, and everyone plays. I'll give you the category, you decide how much to risk, and only then will you see the question. Pick one person on each team to type on their phone." },
  tie: { q: 'Closest number wins: at its farthest point, how many miles from Earth did Artemis II get?', a: '252,756 miles' }
};
