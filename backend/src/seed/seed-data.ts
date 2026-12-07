export const CATEGORIES = [
  "O'zbek adabiyoti", 'Jahon klassikasi', 'Fantastika', 'Detektiv',
  'Psixologiya va rivojlanish', 'Tarix', 'Bolalar adabiyoti', 'Ilm-fan va texnologiya',
];

const UZ = "O'zbek adabiyoti", WC = 'Jahon klassikasi', FA = 'Fantastika', DE = 'Detektiv';
const PS = 'Psixologiya va rivojlanish', TA = 'Tarix', KI = 'Bolalar adabiyoti', IL = 'Ilm-fan va texnologiya';

// [nomi, muallif, kategoriya]
export const BOOKS: [string, string, string][] = [
  ["O'tkan kunlar", 'Abdulla Qodiriy', UZ], ['Mehrobdan chayon', 'Abdulla Qodiriy', UZ], ['Obid ketmon', 'Abdulla Qodiriy', UZ],
  ['Kecha va kunduz', "Cho'lpon", UZ], ['Sariq devni minib', "Xudoyberdi To'xtaboyev", UZ], ['Shum bola', "G'afur G'ulom", UZ],
  ['Ikki eshik orasi', "O'tkir Hoshimov", UZ], ['Dunyoning ishlari', "O'tkir Hoshimov", UZ], ['Otamdan qolgan dalalar', "Tog'ay Murod", UZ],
  ['Navoiy', 'Oybek', UZ], ["Qutlug' qon", 'Oybek', UZ], ['Sarob', 'Abdulla Qahhor', UZ], ['Sinchalak', 'Abdulla Qahhor', UZ],
  ['Shaytanat', 'Tohir Malik', UZ], ["Ulug'bek xazinasi", 'Odil Yoqubov', UZ], ['Yulduzli tunlar', 'Pirimqul Qodirov', UZ],
  ['Humoyun va Akbar', 'Pirimqul Qodirov', UZ], ['Boburnoma', 'Zahiriddin Muhammad Bobur', UZ], ['Xamsa', 'Alisher Navoiy', UZ],
  ['Mantiq ut-tayr', 'Alisher Navoiy', UZ],

  ['Jinoyat va jazo', 'Fyodor Dostoyevskiy', WC], ['Aka-uka Karamazovlar', 'Fyodor Dostoyevskiy', WC], ['Telba', 'Fyodor Dostoyevskiy', WC],
  ['Urush va tinchlik', 'Lev Tolstoy', WC], ['Anna Karenina', 'Lev Tolstoy', WC], ['Usta va Margarita', 'Mixail Bulgakov', WC],
  ['Chol va dengiz', 'Ernest Xeminguey', WC], ['Buyuk Getsbi', 'F. Skott Fitsjerald', WC], ['1984', 'Jorj Oruell', WC],
  ['Hayvonlar fermasi', 'Jorj Oruell', WC], ['Don Kixot', 'Migel de Servantes', WC], ['Notr-Dam sobori', 'Viktor Gyugo', WC],
  ['Baxtsizlar', 'Viktor Gyugo', WC], ['Graf Monte-Kristo', 'Aleksandr Dyuma', WC], ['Uch mushketyor', 'Aleksandr Dyuma', WC],
  ['Jeyn Eyr', 'Sharlotta Bronte', WC], ['Dorian Greyning portreti', 'Oskar Uayld', WC], ["Yolg'izlikning yuz yili", 'Gabriel Garsia Markes', WC],
  ['Begona', 'Alber Kamyu', WC], ['Ona', 'Maksim Gorkiy', WC], ['Kichik shahzoda', 'Antuan de Sent-Ekzyuperi', WC], ['Alkimyogar', 'Paulo Koelo', WC],

  ['Garri Potter va falsafa toshi', 'Dj. K. Rouling', FA], ['Uzuklar hukmdori', 'Dj. R. R. Tolkin', FA], ['Xobbit', 'Dj. R. R. Tolkin', FA],
  ['Dyuna', 'Frenk Gerbert', FA], ['Fondatsiya', 'Ayzek Azimov', FA], ['Marslik', 'Endi Ueyr', FA], ['Narniya yilnomalari', 'K. S. Lyuis', FA],
  ["Taxtlar o'yini", 'Jorj R. R. Martin', FA], ['Metro 2033', 'Dmitriy Gluxovskiy', FA], ["Ender o'yini", 'Orson Skott Kard', FA],
  ['2001: Kosmik odisseya', 'Artur Klark', FA], ['Dunyolar urushi', 'Gerbert Uells', FA], ['Vaqt mashinasi', 'Gerbert Uells', FA],
  ['Yigirma ming fersax suv ostida', 'Jyul Vern', FA], ['Yer markaziga sayohat', 'Jyul Vern', FA],

  ['Sherlok Xolms haqida hikoyalar', 'Artur Konan Doyl', DE], ['Sharq ekspressidagi qotillik', 'Agata Kristi', DE],
  ['Va keyin hech kim qolmadi', 'Agata Kristi', DE], ["Nil daryosidagi o'lim", 'Agata Kristi', DE], ['Da Vinchi siri', 'Den Braun', DE],
  ['Farishtalar va jinlar', 'Den Braun', DE], ['Ajdar tatuirovkali qiz', 'Stig Larsson', DE], ["Yo'qolgan qiz", 'Gilyan Flinn', DE],
  ['Maltalik lochin', 'Deshil Xammet', DE], ['Uzoq xayrlashuv', 'Rimond Chandler', DE],

  ['Atom odatlar', 'Jeyms Klir', PS], ["Boy ota, kambag'al ota", 'Robert Kiyosaki', PS], ["Tez va sekin o'ylash", 'Daniel Kaneman', PS],
  ["Insonning ma'no izlashi", 'Viktor Frankl', PS], ['Samarali insonning 7 odati', 'Stiven Kovi', PS],
  ["Do'st orttirish va odamlarga ta'sir qilish", 'Deyl Karnegi', PS], ['Chuqur ishlash', 'Kal Nyuport', PS], ['Pul psixologiyasi', 'Morgan Xausel', PS],
  ['Fikrlash psixologiyasi', 'Kerol Dvek', PS], ["Parvo qilmaslik san'ati", 'Mark Manson', PS], ['Bobildagi eng boy odam', 'Jorj Klayson', PS],
  ["O'ylang va boy bo'ling", 'Napoleon Xill', PS], ['Biz nima uchun uxlaymiz', 'Met Uoker', PS], ["O'zimga mulohazalar", 'Mark Avreliy', PS],
  ['Oqim', 'Mixay Chiksentmixayi', PS],

  ['Amir Temur tuzuklari', 'Amir Temur', TA], ["Ipak yo'llari", 'Piter Frankopan', TA], ["Qurol, mikroblar va po'lat", 'Jared Daymond', TA],
  ["Chingizxon va zamonaviy dunyoning tug'ilishi", 'Jek Uezerford', TA], ['Marko Polo sayohatlari', 'Marko Polo', TA],
  ['Dunyoning qisqacha tarixi', 'Ernst Gombrix', TA], ['Sapiens', 'Yuval Noy Xarari', TA], ['Homo Deus', 'Yuval Noy Xarari', TA],
  ['Tarix saboqlari', 'Uill va Ariel Durant', TA], ['Ikkinchi jahon urushi', 'Entoni Biver', TA],

  ['Pinokkio', 'Karlo Kollodi', KI], ["Alisa mo'jizalar mamlakatida", 'Lyuis Kerroll', KI], ['Robinzon Kruzo', 'Daniel Defo', KI],
  ['Tom Soyerning sarguzashtlari', 'Mark Tven', KI], ['Gekklberri Finnning sarguzashtlari', 'Mark Tven', KI], ['Maugli', 'Radyard Kipling', KI],
  ['Andersen ertaklari', 'Xans Kristian Andersen', KI], ['Aka-uka Grimmlar ertaklari', 'Aka-uka Grimmlar', KI],
  ['Oz mamlakati sehrgari', 'Layman Frenk Baum', KI], ['Pippi Uzunchorap', 'Astrid Lindgren', KI], ['Ming bir kecha', 'Xalq ertaklari', KI],
  ['Qizil qalpoqcha', 'Sharl Perro', KI],

  ['Vaqtning qisqacha tarixi', 'Stiven Xoking', IL], ['Kosmos', 'Karl Sagan', IL], ['Xudbin gen', 'Richard Dokinz', IL],
  ['Turlarning kelib chiqishi', 'Charlz Darvin', IL], ['Shoshilinch astrofizika', 'Nil deGrass Tayson', IL],
  ['Deyarli hamma narsaning qisqacha tarixi', 'Bill Brayson', IL], ['Toza kod', 'Robert Martin', IL], ['Pragmatik dasturchi', 'Endryu Xant, Devid Tomas', IL],
  ["Albatta hazillashyapsiz, janob Feynman!", 'Richard Feynman', IL], ['Algoritmlarni tushunish', 'Aditya Bxargava', IL],
  ["Dasturlash san'ati", 'Donald Knut', IL], ['Miya qoidalari', 'Jon Medina', IL],
];

/** Qo'shimcha kitoblar: boshqa tillarda. [nomi, muallif, kategoriya, til] */
export const EXTRA_BOOKS: [string, string, string, string][] = [
  // Inglizcha
  ['Atomic Habits', 'James Clear', PS, 'en'], ['Deep Work', 'Cal Newport', PS, 'en'], ['Thinking, Fast and Slow', 'Daniel Kahneman', PS, 'en'],
  ['The 7 Habits of Highly Effective People', 'Stephen R. Covey', PS, 'en'], ['The Psychology of Money', 'Morgan Housel', PS, 'en'],
  ['Sapiens: A Brief History of Humankind', 'Yuval Noah Harari', TA, 'en'], ['Nineteen Eighty-Four', 'George Orwell', WC, 'en'], ['Dune', 'Frank Herbert', FA, 'en'],
  ['The Hobbit', 'J.R.R. Tolkien', FA, 'en'], ['Clean Code', 'Robert C. Martin', IL, 'en'], ['The Pragmatic Programmer', 'Andrew Hunt', IL, 'en'],
  ['The Great Gatsby', 'F. Scott Fitzgerald', WC, 'en'], ['Pride and Prejudice', 'Jane Austen', WC, 'en'], ['Murder on the Orient Express', 'Agatha Christie', DE, 'en'],
  // Ruscha
  ['Преступление и наказание', 'Фёдор Достоевский', WC, 'ru'], ['Война и мир', 'Лев Толстой', WC, 'ru'], ['Мастер и Маргарита', 'Михаил Булгаков', WC, 'ru'],
  ['Анна Каренина', 'Лев Толстой', WC, 'ru'], ['Мёртвые души', 'Николай Гоголь', WC, 'ru'], ['Отцы и дети', 'Иван Тургенев', WC, 'ru'],
  ['Двенадцать стульев', 'Ильф и Петров', WC, 'ru'], ['Маленький принц', 'Антуан де Сент-Экзюпери', KI, 'ru'],
  // Turkcha
  ['Kürk Mantolu Madonna', 'Sabahattin Ali', WC, 'tr'], ['Çalıkuşu', 'Reşat Nuri Güntekin', WC, 'tr'], ['Tutunamayanlar', 'Oğuz Atay', WC, 'tr'],
  ['Saatleri Ayarlama Enstitüsü', 'Ahmet Hamdi Tanpınar', WC, 'tr'], ['İnce Memed', 'Yaşar Kemal', WC, 'tr'],
  // Qozoqcha
  ['Абай жолы', 'Мұхтар Әуезов', WC, 'kk'], ['Көшпенділер', 'Ілияс Есенберлин', TA, 'kk'],
];

/** O'zbekcha nomli tarjima kitoblarning asl nomi va muallifi — haqiqiy muqovani topish uchun */
export const ORIGINALS: Record<string, [string, string]> = {
  'Jinoyat va jazo': ['Crime and Punishment', 'Dostoevsky'], 'Aka-uka Karamazovlar': ['The Brothers Karamazov', 'Dostoevsky'],
  'Telba': ['The Idiot', 'Dostoevsky'], 'Urush va tinchlik': ['War and Peace', 'Tolstoy'], 'Anna Karenina': ['Anna Karenina', 'Tolstoy'],
  'Usta va Margarita': ['The Master and Margarita', 'Bulgakov'], 'Chol va dengiz': ['The Old Man and the Sea', 'Hemingway'],
  'Buyuk Getsbi': ['The Great Gatsby', 'Fitzgerald'], '1984': ['1984', 'Orwell'], 'Hayvonlar fermasi': ['Animal Farm', 'Orwell'],
  'Don Kixot': ['Don Quixote', 'Cervantes'], 'Notr-Dam sobori': ['The Hunchback of Notre-Dame', 'Hugo'], 'Baxtsizlar': ['Les Misérables', 'Hugo'],
  'Graf Monte-Kristo': ['The Count of Monte Cristo', 'Dumas'], 'Uch mushketyor': ['The Three Musketeers', 'Dumas'],
  'Jeyn Eyr': ['Jane Eyre', 'Bronte'], 'Dorian Greyning portreti': ['The Picture of Dorian Gray', 'Wilde'],
  "Yolg'izlikning yuz yili": ['One Hundred Years of Solitude', 'Garcia Marquez'], 'Begona': ['The Stranger', 'Camus'],
  'Ona': ['Mother', 'Gorky'], 'Kichik shahzoda': ['The Little Prince', 'Saint-Exupery'], 'Alkimyogar': ['The Alchemist', 'Coelho'],
  'Garri Potter va falsafa toshi': ["Harry Potter and the Philosopher's Stone", 'Rowling'], 'Uzuklar hukmdori': ['The Lord of the Rings', 'Tolkien'],
  'Xobbit': ['The Hobbit', 'Tolkien'], 'Dyuna': ['Dune', 'Herbert'], 'Fondatsiya': ['Foundation', 'Asimov'], 'Marslik': ['The Martian', 'Weir'],
  'Narniya yilnomalari': ['The Chronicles of Narnia', 'Lewis'], "Taxtlar o'yini": ['A Game of Thrones', 'Martin'],
  'Metro 2033': ['Metro 2033', 'Glukhovsky'], "Ender o'yini": ["Ender's Game", 'Card'], '2001: Kosmik odisseya': ['2001: A Space Odyssey', 'Clarke'],
  'Dunyolar urushi': ['The War of the Worlds', 'Wells'], 'Vaqt mashinasi': ['The Time Machine', 'Wells'],
  'Yigirma ming fersax suv ostida': ['Twenty Thousand Leagues Under the Sea', 'Verne'], 'Yer markaziga sayohat': ['Journey to the Center of the Earth', 'Verne'],
  'Sherlok Xolms haqida hikoyalar': ['The Adventures of Sherlock Holmes', 'Doyle'], 'Sharq ekspressidagi qotillik': ['Murder on the Orient Express', 'Christie'],
  'Va keyin hech kim qolmadi': ['And Then There Were None', 'Christie'], "Nil daryosidagi o'lim": ['Death on the Nile', 'Christie'],
  'Da Vinchi siri': ['The Da Vinci Code', 'Brown'], 'Farishtalar va jinlar': ['Angels & Demons', 'Brown'],
  'Ajdar tatuirovkali qiz': ['The Girl with the Dragon Tattoo', 'Larsson'], "Yo'qolgan qiz": ['Gone Girl', 'Flynn'],
  'Maltalik lochin': ['The Maltese Falcon', 'Hammett'], 'Uzoq xayrlashuv': ['The Long Goodbye', 'Chandler'],
  'Atom odatlar': ['Atomic Habits', 'Clear'], "Boy ota, kambag'al ota": ['Rich Dad Poor Dad', 'Kiyosaki'],
  "Tez va sekin o'ylash": ['Thinking, Fast and Slow', 'Kahneman'], "Insonning ma'no izlashi": ["Man's Search for Meaning", 'Frankl'],
  'Samarali insonning 7 odati': ['The 7 Habits of Highly Effective People', 'Covey'],
  "Do'st orttirish va odamlarga ta'sir qilish": ['How to Win Friends and Influence People', 'Carnegie'],
  'Chuqur ishlash': ['Deep Work', 'Newport'], 'Pul psixologiyasi': ['The Psychology of Money', 'Housel'],
  'Fikrlash psixologiyasi': ['Mindset', 'Dweck'], "Parvo qilmaslik san'ati": ['The Subtle Art of Not Giving a F*ck', 'Manson'],
  'Bobildagi eng boy odam': ['The Richest Man in Babylon', 'Clason'], "O'ylang va boy bo'ling": ['Think and Grow Rich', 'Hill'],
  'Biz nima uchun uxlaymiz': ['Why We Sleep', 'Walker'], "O'zimga mulohazalar": ['Meditations', 'Marcus Aurelius'], 'Oqim': ['Flow', 'Csikszentmihalyi'],
  "Ipak yo'llari": ['The Silk Roads', 'Frankopan'], "Qurol, mikroblar va po'lat": ['Guns, Germs, and Steel', 'Diamond'],
  'Dunyoning qisqacha tarixi': ['A Little History of the World', 'Gombrich'], 'Sapiens': ['Sapiens', 'Harari'], 'Homo Deus': ['Homo Deus', 'Harari'],
  'Pinokkio': ['Pinocchio', 'Collodi'], "Alisa mo'jizalar mamlakatida": ["Alice's Adventures in Wonderland", 'Carroll'],
  'Robinzon Kruzo': ['Robinson Crusoe', 'Defoe'], 'Tom Soyerning sarguzashtlari': ['The Adventures of Tom Sawyer', 'Twain'],
  'Gekklberri Finnning sarguzashtlari': ['Adventures of Huckleberry Finn', 'Twain'], 'Maugli': ['The Jungle Book', 'Kipling'],
  'Oz mamlakati sehrgari': ['The Wonderful Wizard of Oz', 'Baum'], 'Pippi Uzunchorap': ['Pippi Longstocking', 'Lindgren'],
  'Vaqtning qisqacha tarixi': ['A Brief History of Time', 'Hawking'], 'Kosmos': ['Cosmos', 'Sagan'], 'Xudbin gen': ['The Selfish Gene', 'Dawkins'],
  'Turlarning kelib chiqishi': ['On the Origin of Species', 'Darwin'], 'Shoshilinch astrofizika': ['Astrophysics for People in a Hurry', 'Tyson'],
  'Deyarli hamma narsaning qisqacha tarixi': ['A Short History of Nearly Everything', 'Bryson'], 'Toza kod': ['Clean Code', 'Martin'],
  'Pragmatik dasturchi': ['The Pragmatic Programmer', 'Hunt'], 'Albatta hazillashyapsiz, janob Feynman!': ["Surely You're Joking, Mr. Feynman!", 'Feynman'],
  'Algoritmlarni tushunish': ['Grokking Algorithms', 'Bhargava'], "Dasturlash san'ati": ['The Art of Computer Programming', 'Knuth'],
  'Miya qoidalari': ['Brain Rules', 'Medina'],
};
