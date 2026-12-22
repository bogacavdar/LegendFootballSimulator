"""Kiril, Arap ve Yunan harfli adlar -> Latin harfleri (yalnizca Latin yazimi hic bilinmeyenler icin). latin(ad)"""
import re,unicodedata
K=dict(zip('абвгґдезийклмнопрстуфъыьэіїў',['a','b','v','g','g','d','e','z','i','i','k','l','m','n','o','p','r','s','t','u','f','','y','','e','i','yi','w']))
K.update({'ё':'yo','ж':'zh','х':'kh','ц':'ts','ч':'ch','ш':'sh','щ':'shch','ю':'yu','я':'ya','є':'ye','ћ':'ć','ђ':'đ','ј':'j','љ':'lj','њ':'nj','џ':'dž','ә':'a','ғ':'gh','қ':'q','ң':'ng','ө':'o','ұ':'u','ү':'u','һ':'h','’':'',"'":''})
G=dict(zip('αβγδεζηθικλμνξοπρσςτυφχψω',['a','v','g','d','e','z','i','th','i','k','l','m','n','x','o','p','r','s','s','t','y','f','ch','ps','o']))
def kir(s):
    uk=bool(re.search('[іїєґІЇЄҐ]',s)); o=[]
    for w in re.split(r'(\s+|-)',s):
        r=''
        for i,c in enumerate(w):
            l=c.lower()
            if l in K:
                t=K[l]
                if l=='е' and not uk and (i==0 or w[i-1].lower() in 'аеёиоуыэюяьъ'): t='ye'
                if uk and l=='и': t='y'
                if uk and l=='г': t='h'
                if l=='й' and i and w[i-1].lower() in 'иы' and i==len(w)-1: t='' if not uk else 'i'
                r+=t.capitalize() if c.isupper() else t
            elif c in 'ʼ`': pass
            else: r+=c
        o.append(re.sub(r'iy$|yy$','y',r))
    return ''.join(o)
A={}
for l in '''عبد Abdul|محمد Mohammed|أحمد Ahmed|احمد Ahmed|علي Ali|الله Allah|خالد Khaled|إبراهيم Ibrahim|ابراهيم Ibrahim|حسن Hassan|حسين Hussein|العزيز Aziz|الرحمن Rahman|عيسى Issa|صالح Saleh|فهد Fahad|يوسف Youssef|فيصل Faisal|سلطان Sultan|محمود Mahmoud|آل Al|الدوسري Al-Dosari|سعد Saad|نواف Nawaf|راشد Rashed|العنزي Al-Anazi|سعيد Saeed|ناصر Nasser|الشمري Al-Shammari|سلمان Salman|الدين Eddine|حمد Hamad|منصور Mansour|سالم Salem|عمر Omar|سعود Saud|جاسم Jassim|أبو Abu|ابو Abu|عادل Adel|المجيد Majeed|فارس Fares|جعفر Jaafar|الحربي Al-Harbi|وليد Waleed|مشاري Mishari|إسماعيل Ismail|اسماعيل Ismail|ياسر Yasser|نايف Naif|يحيى Yahya|يحيي Yahya|بن bin|عباس Abbas|خليفة Khalifa|القحطاني Al-Qahtani|عمار Ammar|ريان Rayan|سيد Sayed|السيد El-Sayed|عماد Emad|موسى Moussa|ماجد Majed|تركي Turki|الكريم Karim|سيف Saif|طلال Talal|حبيب Habib|جابر Jaber|راكان Rakan|الجهني Al-Juhani|هوساوي Hawsawi|عسيري Asiri|خليل Khalil|صادق Sadeq|جمال Jamal|اللطيف Latif|عدنان Adnan|الشمراني Al-Shamrani|العيسى Al-Issa|الشهري Al-Shehri|جمعة Jumaa|حمزة Hamza|مهدي Mahdi|مصطفى Mustafa|المطيري Al-Mutairi|الشيخ Al-Sheikh|بندر Bandar|أنس Anas|أمير Amir|الأمير Al-Amir|حسام Hossam|فواز Fawaz|مشعل Mishaal|هاشم Hashem|البلوي Al-Balawi|العصفور Al-Asfour|مرزوق Marzouq|بشير Bashir|صلاح Salah|الدخيل Al-Dakhil|معتز Moataz|جوهر Jawhar|مساعد Musaed|هيثم Haitham|مروان Marwan|حمود Hammoud|حميد Hamid|عامر Amer|العمري Al-Omari|الهليل Al-Hulail|بدر Badr|طوق Tawq|زايد Zayed|السعيد Al-Saeed|خيري Khairy|البلوشي Al-Balushi|يعقوب Yaqoub|هزازي Hazazi|نادر Nader|عقيل Aqeel|المولد Al-Muwallad|الخيبري Al-Khaibari|الوهاب Wahab|قمبر Qambar|العتيبي Al-Otaibi|غلوم Ghuloom|محسن Mohsen|يونس Younes|رياض Riyad|طارق Tariq|عثمان Othman|عبيد Obaid|أسامة Osama|الفرحان Al-Farhan|حاتم Hatem|سليمان Suleiman|عاشور Ashour|سرور Suroor|بكر Bakr|مجرشي Majrashi|درويش Darwish|عبدالله Abdullah|الثنيان Al-Thunayan|مصبح Musabah|بو Bou|الرؤوف Raouf|جميل Jamil|هادي Hadi|الهادي Hadi|مصباح Mesbah|نور Nour|كميل Kamil|مهند Muhannad|السلطان Al-Sultan|باقر Baqer|الحمادي Al-Hammadi|القميزي Al-Qumaizi|فايز Fayez|ضياء Diaa|المنتشري Al-Muntashari|فؤاد Fouad|الغامدي Al-Ghamdi|باسل Basel|فتحي Fathi|عبده Abdo|حيدر Haidar|المالكي Al-Maliki|مبارك Mubarak|عوض Awad|بلال Bilal|مالك Malek|هبه Heba|حسان Hassan|مراد Murad|أنور Anwar|سمير Samir|زكريا Zakaria|بخيت Bakhit|عيد Eid|صباح Sabah|حامد Hamed|جواد Jawad|مؤيد Muayad|عبدالرحمن Abdulrahman|عبدالعزيز Abdulaziz|توفيق Tawfiq|تاج Taj|حماد Hammad|ميرزا Mirza|سامي Sami|الإله Ilah|الشامسي Al-Shamsi|صديق Siddiq|مغربي Maghrabi|يزيد Yazid|مصعب Musab|عزام Azzam|كعبي Kaabi|الكعبي Al-Kaabi|سند Sanad|صابر Saber|فاضل Fadel|فرج Faraj|الناصر Al-Nasser|ثابت Thabet|فوزي Fawzi|تراوري Traoré|بركات Barakat|عمرو Amr|المري Al-Marri|رمضان Ramadan|هاني Hani|كريم Karim|رامي Rami|زياد Ziad|الأهلي Al-Ahli|الاتحاد Al-Ittihad|النصر Al-Nasr|الهلال Al-Hilal|الشباب Al-Shabab|الوحدة Al-Wahda|القادسية Al-Qadisiya|العربي Al-Arabi|الاستقلال Al-Istiqlal|الأمل Al-Amal|المعالي Al-Maali|الرياضي SC|الرياضية SC|الزمالك Zamalek|القاهرة Kahire|بغداد Bağdat|شباب Shabab|اتحاد Ittihad|نادي |فريق |لكرة |القدم |كرة |منتخب '''.split('|'): a,_,b=l.strip().partition(' '); A[a]=b
H=dict(zip('ابتثجحخدذرزسشصضطظعغفقكلمنهويةىأإآءئؤپچڤگ',['a','b','t','th','j','h','kh','d','dh','r','z','s','sh','s','d','t','z','a','gh','f','q','k','l','m','n','h','w','y','a','a','a','i','a','','e','o','p','ch','v','g']))
def arap(s):
    s=re.sub('[\u064b-\u065f\u0640]','',s); s=re.sub(r'\bعبد\s+(ال\w+)',lambda m:'عبد_'+m[1],s); o=[]
    for w in s.split():
        if w.startswith('عبد_'): t=A.get(w[4:]) or harf(w[6:]); o.append('Abdullah' if w[4:]=='الله' else 'Abdul'+t.replace('Al-','').lower() if t else 'Abdul'); continue
        o.append(A[w] if w in A else ('Al-'+harf(w[2:]) if w.startswith('ال') and len(w)>4 else harf(w)))
    return ' '.join(x for x in o if x)
def harf(w):                                                # sesliler yazilmaz: iki sessizin arasina a konur
    r=''; sesli=lambda c:c in 'aeiou'
    for i,c in enumerate(w):
        t=H.get(c,c if not '\u0600'<=c<='\u06ff' else '')
        if c=='و' and 0<i and not sesli(r[-1:]) : t='ou'
        elif c=='ي' and 0<i and not sesli(r[-1:]): t='i'
        elif t and r and not sesli(r[-1]) and not sesli(t[0]) and i<len(w) and not (i==len(w)-1 and len(w)>3 and len(r)>1 and sesli(r[-2:-1])): t='a'+t
        r+=t
    return r[:1].upper()+r[1:]
def latin(s):
    if not s or not re.search('[\u0370-\u06ff]',s): return s
    if re.search('[\u0600-\u06ff]',s): s=arap(s)
    if re.search('[\u0400-\u052f]',s): s=kir(s)
    if re.search('[\u0370-\u03ff]',s): s=''.join((G.get(c.lower(),c).capitalize() if c.isupper() else G.get(c,c)) for c in unicodedata.normalize('NFD',s) if not unicodedata.combining(c)).replace('ou','ou')
    return re.sub(r'\s+',' ',s.replace('«','').replace('»','')).strip() or s
