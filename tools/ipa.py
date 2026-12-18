"""英文 → ネイティブの崩れた発音記号。自動で合わない文は FIX に手で書く。"""
import re
TXT=[(r"\b"+a+r"\b",b) for a,b in [("going to","gonna"),("want to","wanna"),("I've got to","I gotta"),("I've got a","I gotta"),("got to","gotta"),("have to","hafta"),("should have","shoulda"),("could have","coulda"),("kind of","kinda"),("out of","outta"),("Let me","Lemme"),("Give me","Gimme"),("don't know","dunno")]]
V='aeiouæɑɔəɚɛɜɪʊʌᵻɐ'
FIX={}
def native(en,g2p):
  if en in FIX: return FIX[en]
  t=en
  for a,b in TXT: t=re.sub(a,b,t)
  p=g2p(t).replace('ɐ','ə')
  for a,b in [('dˈʌnoʊ','dənˈoʊ'),('kˈaɪndə','kˈaɪnə'),(' wˌʌt tə ',' wˌʌɾə '),(' wʌt tə ',' wˌʌɾə '),('kˈænt b','kˈænʔ b'),('kˈænt l','kˈænʔ l'),('wˌʌt dˈɪd','wˌʌdˈɪd'),('ˈæskt','ˈæst'),(' ɑːɹ juː ',' ə juː '),('kæn ','kən '),('nt hˈæf','n hˈæf'),('st hˈæf','s hˈæf')]: p=p.replace(a,b)
  v=f'[ˈˌ]?[{V}]'
  # h の脱落（文頭以外の he/him/his/her）
  p=re.sub(r'(?<=\S) h([ˈˌ]?)(iː|i|ɪm|ɪz|ɜːɹ|ɜː|ɚ)(?=[ ,.?!ˈˌaeəæ]|z )',lambda m:' '+m[1]+{'ɜːɹ':'ɚɹ','ɜː':'ɚ','iː':'i'}.get(m[2],m[2]),p)
  # of の f 脱落
  p=re.sub(r' [ˈˌ]?[ʌə]v(?= [^ˈˌ%s])'%V,'ə',p)
  # 子音+y
  p=re.sub(r'd j[uʊ][ːɹ]?','dʒə',p); p=re.sub(r't j[uʊ](ːɹ|ɹ|ː)?',lambda m:'tʃɚ' if m[1] and 'ɹ' in m[1] else 'tʃə',p); p=re.sub(r'(?<=mˈɪ)s juː','ʃə',p)
  p=re.sub(r'\bjuː','jə',p); p=re.sub(r' (tə|tʊ) ',' tə ',p)
  # st/nt + 子音 → t 脱落
  p=re.sub(r'(?<=[sn])t (?=[ˈˌ]?[bdfɡklmnpsvwðʃ])',' ',p)
  # 語末 t + 母音 → はじき音でつなぐ
  p=re.sub(rf'([{V}ː])t ({v})',r'\1ɾ\2',p)
  # 子音 + 母音をつなぐ
  p=re.sub(rf'([bdfɡklmnŋpsvzðʃɹɚ]) ({v})',r'\1\2',p)
  p=re.sub(r't ([ˈˌ]?)ɪm',r't\1ɪm',p).replace('kˈæntʃ','kˈæntʃ').replace('nt i ','nti ')
  return p
