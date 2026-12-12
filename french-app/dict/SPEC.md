# Dictionary entry format

Write a JSON file: one array of objects, one object per line. Each object:

{"fr":"le chien","he":"כלב","en":"luh SHYEHN","hp":"לְה שְׁיֶין","em":"🐶","cat":"animals"}

- fr: the French word, correctly spelled with all accents.
  - Nouns: with the definite article: le / la / l' / les (plural-only words). For l' nouns, add the gender after the word in the he field, e.g. "he":"מטוס (ז)". 
  - Adjectives: masculine / feminine when they differ: "petit / petite". 
  - Verbs: infinitive: "manger".
  - Short set phrases are fine ("s'il te plaît", "tout à coup").
- he: Hebrew meaning, short and simple, words a 10-year-old knows. Several meanings separated by " / ". For adjectives give masc / fem Hebrew too: "קטן / קטנה". Verbs in infinitive: "לאכול".
- en: pronunciation for an English speaker. Syllables split with "-", stressed (usually last) syllable in CAPITALS. Conventions: zh = the s in "measure" (j / soft g), uh = the e in "le", ew = French u (as in "tu"), ahn = nasal an/en, ohn = nasal on, an = nasal in/ain, uhn = nasal un, r as plain r. Examples: bonjour=bohn-ZHOOR, merci=mehr-SEE, le chien=luh SHYEHN, la maison=lah meh-ZOHN, l'écureuil=lay-kew-RUHY, la voiture=lah vwa-TEWR, rouge=ROOZH, quatre-vingts=kat-ruh-VAN, je voudrais=zhuh voo-DREH.
  For "A / B" entries give both: "puh-TEE / puh-TEET".
- hp: the same pronunciation in Hebrew letters, with light niqqud to help a child read it. Conventions: ז' for zh, ש for sh, ו or וו for v, וּ for ou, אִי/יִ for ee, ֶ/ֵ for e sounds, ְה for the "uh" of le/je, final nasal "an" as ן (e.g. pain=פֶּן, vingt=וֶן), "ahn" as אָן/ָאן, "ohn" as וֹן. Examples: bonjour=בּוֹנְז'וּר, merci=מֶרְסִי, le chien=לְה שְׁיֶין, la maison=לָה מֶזוֹן, l'écureuil=לֵקוּרֶיי, la voiture=לָה וּוָאטוּר, rouge=רוּז', le croissant=לְה קְרוּאָסָאן, l'eau=לוֹ, je voudrais=ז'ְה ווּדְרֶה. For "A / B" entries give both separated by " / ".
- em: ONE emoji that clearly pictures the word, or "" if none fits well. Don't force it.
- cat: the category id you were given.

Rules
- Every word must be real, common, correctly spelled French, and the translation must be right. Prefer the word a French child would actually use.
- Kid-appropriate only: no violence-heavy, sexual, drug or swear words.
- No duplicates inside your file. Don't add words that belong to another agent's categories (listed in your task).
- Valid JSON (UTF-8, double quotes, apostrophes inside strings are fine as-is). Validate it at the end with: python3 -c "import json;d=json.load(open('FILE'));print(len(d))"

# Round 2 rules (extra)
- Before writing, load every existing dict/part*.json and collect their "fr" values (lowercased). Do NOT add any word that is already there.
- Aim for the stated number of NEW entries. Still only real, useful words a learner might meet; prefer common over rare.
- Validate at the end and also print how many of your words collide with existing files (should be 0).
