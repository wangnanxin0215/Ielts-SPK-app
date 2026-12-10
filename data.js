/* fluently · 静态数据
   词条沿用原版 12 个听力场景词表，采用紧凑数组以减小体积：
   [word, phonetic, type, meaning, example, translation]
   无任何网络请求，离线可用。 */
(function () {
  "use strict";

  var vocabulary = {
    "S1 住宿租房": [
      ["accommodation", "/əˌkɒməˈdeɪʃn/", "NOUN", "住宿；住处", "Many international students choose on-campus accommodation.", "很多国际学生会选择住在校园宿舍。"],
      ["rent", "/rent/", "NOUN / VERB", "租金；租用", "The rent in the city centre is much higher than in the suburbs.", "市中心的房租比郊区高得多。"],
      ["deposit", "/dɪˈpɒzɪt/", "NOUN", "押金；定金", "You need to pay a deposit before you can move in.", "在入住之前你需要先支付押金。"],
      ["landlord", "/ˈlændlɔːd/", "NOUN", "房东", "The landlord is responsible for major repairs.", "房东负责主要的房屋维修。"],
      ["tenant", "/ˈtenənt/", "NOUN", "房客；租户", "Each tenant must sign the rental contract.", "每一位租户都必须签署租房合同。"],
      ["furnished", "/ˈfɜːnɪʃt/", "ADJECTIVE", "带家具的", "The flat is fully furnished, which is convenient for new students.", "这间公寓是全配家具的，对新生来说很方便。"],
      ["utilities", "/juːˈtɪlətiz/", "NOUN", "水电煤等公共设施费", "Utilities are not included in the rent.", "房租不包含水电等杂费。"],
      ["lease", "/liːs/", "NOUN / VERB", "租约；租契", "The lease will expire at the end of this year.", "这份租约将在今年年底到期。"]
    ],
    "S1 报名登记": [
      ["surname", "/ˈsɜːneɪm/", "NOUN", "姓", "Please write your surname in capital letters.", "请用大写字母填写你的姓氏。"],
      ["nationality", "/ˌnæʃəˈnæləti/", "NOUN", "国籍", "You must state your nationality on the application form.", "你必须在申请表上填写自己的国籍。"],
      ["occupation", "/ɒkjuˈpeɪʃn/", "NOUN", "职业", "Please write your current occupation in the box.", "请在方框内填写你目前的职业。"],
      ["tuition", "/tjuˈɪʃn/", "NOUN", "学费；教学", "International students usually pay higher tuition.", "国际学生通常需要支付更高的学费。"],
      ["scholarship", "/ˈskɒləʃɪp/", "NOUN", "奖学金", "She received a scholarship for her excellent grades.", "她因为成绩优异获得了奖学金。"],
      ["enrol", "/ɪnˈrəʊl/", "VERB", "注册；报名", "You can enrol online for this language course.", "你可以在线报名这门语言课程。"],
      ["deadline", "/ˈdedlaɪn/", "NOUN", "截止日期", "The application deadline is next Friday.", "申请截止日期是下周五。"],
      ["appointment", "/əˈpɔɪntmənt/", "NOUN", "预约", "You need to make an appointment with the course adviser.", "你需要预约课程顾问。"]
    ],
    "S1 医疗健康": [
      ["clinic", "/ˈklɪnɪk/", "NOUN", "诊所；门诊部", "There is a student health clinic on campus.", "校园里有一个学生健康诊所。"],
      ["symptom", "/ˈsɪmptəm/", "NOUN", "症状", "What symptoms have you had so far?", "到目前为止你有哪些症状？"],
      ["prescription", "/prɪˈskrɪpʃn/", "NOUN", "处方", "You will need a prescription to buy this medicine.", "购买这种药需要医生处方。"],
      ["pharmacy", "/ˈfɑːməsi/", "NOUN", "药房", "The pharmacy is opposite the main entrance.", "药房在主入口的对面。"],
      ["dentist", "/ˈdentɪst/", "NOUN", "牙医", "I have made an appointment with the dentist.", "我已经预约了牙医。"],
      ["allergic", "/əˈlɜːdʒɪk/", "ADJECTIVE", "过敏的", "I am allergic to peanuts.", "我对花生过敏。"],
      ["treatment", "/ˈtriːtmənt/", "NOUN", "治疗", "Early treatment can prevent serious problems.", "早期治疗可以避免严重问题。"],
      ["vaccination", "/ˌvæksɪˈneɪʃn/", "NOUN", "疫苗接种", "Children receive free vaccination at school.", "孩子们在学校可以免费接种疫苗。"]
    ],
    "S1 旅行交通": [
      ["itinerary", "/aɪˈtɪnərəri/", "NOUN", "行程；旅行计划", "The travel agent sent me a detailed itinerary.", "旅行社给我发了一份详细的行程表。"],
      ["destination", "/ˌdestɪˈneɪʃn/", "NOUN", "目的地", "Sydney is a popular tourist destination.", "悉尼是一个很受欢迎的旅游目的地。"],
      ["departure", "/dɪˈpɑːtʃə/", "NOUN", "出发；离站", "Please arrive at the airport two hours before departure.", "请在起飞前两小时到达机场。"],
      ["arrival", "/əˈraɪvl/", "NOUN", "到达", "The train arrival time has been delayed.", "火车到达时间被推迟了。"],
      ["platform", "/ˈplætfɔːm/", "NOUN", "站台", "The train will leave from platform 5.", "火车将从五号站台发车。"],
      ["boarding pass", "/ˈbɔːdɪŋ pɑːs/", "NOUN", "登机牌", "Please keep your boarding pass with you at all times.", "请随身保管好你的登机牌。"],
      ["luggage claim", "/ˈlʌɡɪdʒ kleɪm/", "NOUN", "行李提取处", "You can collect your bags at luggage claim.", "你可以在行李提取处领取行李。"],
      ["currency", "/ˈkʌrənsi/", "NOUN", "货币", "You can exchange currency at the airport.", "你可以在机场兑换货币。"]
    ],
    "S2 公共设施": [
      ["leisure centre", "/ˈleʒə ˈsentə/", "NOUN", "休闲中心", "The town leisure centre has a swimming pool and a gym.", "镇上的休闲中心有游泳池和健身房。"],
      ["library", "/ˈlaɪbrəri/", "NOUN", "图书馆", "The library offers quiet study rooms.", "图书馆提供安静的自习室。"],
      ["museum", "/mjuˈziːəm/", "NOUN", "博物馆", "The city museum is free for students.", "这座城市的博物馆对学生免费开放。"],
      ["theatre", "/ˈθɪətə/", "NOUN", "剧院", "We went to the theatre to see a play.", "我们去剧院看了一场话剧。"],
      ["cafeteria", "/ˌkæfəˈtɪəriə/", "NOUN", "自助餐厅", "Students often have lunch in the campus cafeteria.", "学生们经常在校园自助餐厅吃午饭。"],
      ["playground", "/ˈpleɪɡraʊnd/", "NOUN", "操场；游乐场", "There is a large playground behind the school.", "学校后面有一个很大的操场。"],
      ["renovation", "/ˌrenəˈveɪʃn/", "NOUN", "翻新；整修", "The library is closed for renovation.", "图书馆因翻新而关闭。"],
      ["car park", "/ˈkɑː pɑːk/", "NOUN", "停车场", "The car park is free after 6 pm.", "晚上六点之后停车场免费。"]
    ],
    "S2 参观导览": [
      ["attraction", "/əˈtrækʃn/", "NOUN", "景点；吸引人的事物", "The museum is the main tourist attraction in this area.", "这座博物馆是该地区主要的旅游景点。"],
      ["tour", "/tʊə/", "NOUN / VERB", "参观；旅游", "We booked a guided tour of the castle.", "我们预订了城堡的导览参观。"],
      ["visitor", "/ˈvɪzɪtə/", "NOUN", "游客；访客", "The park receives thousands of visitors every year.", "这座公园每年接待成千上万的游客。"],
      ["brochure", "/ˈbrəʊʃə/", "NOUN", "宣传册", "You can pick up a brochure at the entrance.", "你可以在入口处领取宣传册。"],
      ["exhibition", "/ˌeksɪˈbɪʃn/", "NOUN", "展览", "The new art exhibition opens next week.", "新的艺术展览将于下周开幕。"],
      ["audio guide", "/ˈɔːdiəʊ ɡaɪd/", "NOUN", "语音导览", "The audio guide is available in several languages.", "语音导览提供多种语言版本。"],
      ["entrance fee", "/ˈentrəns fiː/", "NOUN", "门票费", "There is no entrance fee for children under five.", "五岁以下儿童免门票。"],
      ["queue", "/kjuː/", "NOUN / VERB", "队伍；排队", "We had to queue for half an hour to buy tickets.", "我们排了半个小时的队才买到票。"]
    ],
    "S3 作业与课程": [
      ["assignment", "/əˈsaɪnmənt/", "NOUN", "作业；任务", "We have to submit this assignment by Monday.", "我们必须在周一之前交这份作业。"],
      ["coursework", "/ˈkɔːswɜːk/", "NOUN", "平时作业（计入成绩）", "Coursework counts for 40 percent of the final grade.", "平时作业占期末成绩的 40%。"],
      ["deadline", "/ˈdedlaɪn/", "NOUN", "截止期限", "I nearly missed the essay deadline.", "我差点错过论文截止日期。"],
      ["draft", "/drɑːft/", "NOUN / VERB", "草稿", "It is a good idea to write a draft before the final version.", "在写定稿前先写一份草稿是个好主意。"],
      ["outline", "/ˈaʊtlaɪn/", "NOUN / VERB", "提纲；概要", "The teacher asked us to prepare an outline for the presentation.", "老师让我们为展示准备一个提纲。"],
      ["reference", "/ˈrefrəns/", "NOUN", "参考文献；引用", "Do not forget to include a reference list.", "不要忘记附上参考文献列表。"],
      ["plagiarism", "/ˈpleɪdʒərɪzəm/", "NOUN", "抄袭", "Plagiarism is taken very seriously at university.", "大学对抄袭行为非常严肃。"],
      ["feedback", "/ˈfiːdbæk/", "NOUN", "反馈", "We received detailed feedback on our group project.", "我们收到了关于小组项目的详细反馈。"]
    ],
    "S3 学术话题": [
      ["sustainable", "/səˈsteɪnəbəl/", "ADJECTIVE", "可持续的；不破坏环境的", "We need to find more sustainable ways to travel.", "我们需要找到更可持续的出行方式。"],
      ["environment", "/ɪnˈvaɪrənmənt/", "NOUN", "环境", "Many young people care about protecting the environment.", "许多年轻人关心环境保护。"],
      ["sustainability", "/səˌsteɪnəˈbɪləti/", "NOUN", "可持续性", "Sustainability is a key issue in modern cities.", "可持续性是现代城市中的关键议题。"],
      ["renewable", "/rɪˈnjuːəbl/", "ADJECTIVE", "可再生的", "Governments are investing more in renewable energy.", "各国政府正在加大对可再生能源的投资。"],
      ["migration", "/maɪˈɡreɪʃn/", "NOUN", "迁移；迁徙", "Rural to urban migration is a common trend.", "从农村到城市的迁移是一种普遍趋势。"],
      ["technology", "/tekˈnɒlədʒi/", "NOUN", "科技", "Technology has changed the way we communicate.", "科技改变了我们的交流方式。"],
      ["education", "/ˌedʒuˈkeɪʃn/", "NOUN", "教育", "Access to education can reduce poverty.", "获得教育机会可以减少贫困。"],
      ["research", "/rɪˈsɜːtʃ/", "NOUN / VERB", "研究", "This research focuses on student motivation.", "这项研究关注学生的学习动机。"],
      ["evidence", "/ˈevɪdəns/", "NOUN", "证据", "There is strong evidence to support this theory.", "有有力的证据支持这一理论。"]
    ],
    "S4 讲座学术": [
      ["archaeology", "/ˌɑːkiˈɒlədʒi/", "NOUN", "考古学", "He is studying archaeology at university.", "他在大学主修考古学。"],
      ["civilisation", "/ˌsɪvəlaɪˈzeɪʃn/", "NOUN", "文明", "The lecture was about ancient Chinese civilisation.", "这场讲座讲的是中国古代文明。"],
      ["sediment", "/ˈsedɪmənt/", "NOUN", "沉积物", "Scientists examined the sediment at the bottom of the lake.", "科学家们检测了湖底的沉积物。"],
      ["fossil", "/ˈfɒsl/", "NOUN", "化石", "They discovered dinosaur fossils in the desert.", "他们在沙漠中发现了恐龙化石。"],
      ["evolution", "/ˌiːvəˈluːʃn/", "NOUN", "进化；演变", "The lecturer explained the evolution of this species.", "讲师解释了这个物种的进化过程。"],
      ["ecosystem", "/ˈiːkəʊsɪstəm/", "NOUN", "生态系统", "Tourism can damage the local ecosystem.", "旅游业可能破坏当地的生态系统。"],
      ["hypothesis", "/haɪˈpɒθəsɪs/", "NOUN", "假设", "The researcher tested the hypothesis with two experiments.", "研究者通过两次实验检验了这一假设。"],
      ["conclusion", "/kənˈkluːʒn/", "NOUN", "结论", "In conclusion, the results support our main argument.", "总之，研究结果支持我们的主要论点。"]
    ],
    "S1 求职与银行": [
      ["vacancy", "/ˈveɪkənsi/", "NOUN", "空缺职位", "There is a vacancy for a part-time assistant.", "目前有一个兼职助理的职位空缺。"],
      ["applicant", "/ˈæplɪkənt/", "NOUN", "申请人", "Each applicant must submit a CV.", "每位申请人都必须提交简历。"],
      ["interview", "/ˈɪntəvjuː/", "NOUN / VERB", "面试", "The interview will last about twenty minutes.", "面试将持续大约二十分钟。"],
      ["CV", "/ˌsiː ˈviː/", "NOUN", "简历", "Make sure your CV is clear and concise.", "确保你的简历清晰简洁。"],
      ["salary", "/ˈsæləri/", "NOUN", "薪水", "The salary is paid monthly.", "工资按月发放。"],
      ["shift", "/ʃɪft/", "NOUN", "班次", "Staff work in three eight-hour shifts.", "员工分三班，每班八小时。"],
      ["account", "/əˈkaʊnt/", "NOUN", "账户", "You can check your bank account online.", "你可以在线查询你的银行账户。"],
      ["budget", "/ˈbʌdʒɪt/", "NOUN / VERB", "预算", "It is important to budget your living expenses carefully.", "认真规划生活预算非常重要。"]
    ],
    "S2 方位与指路": [
      ["opposite", "/ˈɒpəzɪt/", "PREPOSITION", "在……对面", "The bus stop is opposite the supermarket.", "公交车站在超市对面。"],
      ["next to", "/nekst tuː/", "PREPOSITION", "紧邻", "The library is next to the science building.", "图书馆紧挨着理科楼。"],
      ["junction", "/ˈdʒʌŋkʃn/", "NOUN", "交叉路口", "Turn left at the next junction.", "在下一个路口左转。"],
      ["roundabout", "/ˈraʊndəbaʊt/", "NOUN", "环岛", "Go straight over the roundabout.", "在环岛直行通过。"],
      ["straight ahead", "/streɪt əˈhed/", "ADVERB", "一直向前", "Walk straight ahead for five minutes.", "一直向前走五分钟。"],
      ["turn left", "/tɜːn left/", "VERB", "左转", "Turn left at the traffic lights.", "在红绿灯处左转。"],
      ["pedestrian crossing", "/pəˈdestriən ˈkrɒsɪŋ/", "NOUN", "人行横道", "Use the pedestrian crossing to cross the road.", "请在人行横道过马路。"],
      ["bridge", "/brɪdʒ/", "NOUN", "桥", "Go over the bridge and the park is on your right.", "过桥之后，公园就在你的右手边。"]
    ],
    "拼写易错词": [
      ["accommodation", "/əˌkɒməˈdeɪʃn/", "NOUN", "住宿（双 c 双 m，注意拼写）", "Spelling “accommodation” correctly is important in the exam.", "在考试中正确拼写 accommodation 很重要。"],
      ["necessary", "/ˈnesəsəri/", "ADJECTIVE", "必要的（一个 c 两个 s）", "It is necessary to bring your ID card to the test centre.", "带上身份证件去考场是必要的。"],
      ["environment", "/ɪnˈvaɪrənmənt/", "NOUN", "环境（中间有 n）", "The government should protect the natural environment.", "政府应该保护自然环境。"],
      ["government", "/ˈɡʌvənmənt/", "NOUN", "政府（中间有 n）", "The government has introduced new policies.", "政府出台了新政策。"],
      ["receipt", "/rɪˈsiːt/", "NOUN", "收据（p 不发音）", "Please keep the receipt in case you need a refund.", "请保留收据，以防需要退款。"],
      ["colleague", "/ˈkɒliːɡ/", "NOUN", "同事（-league 结尾）", "I share an office with a friendly colleague.", "我和一位友好的同事共用一个办公室。"],
      ["questionnaire", "/ˌkwestʃəˈneə/", "NOUN", "问卷（双 n）", "Participants completed an online questionnaire.", "参与者填写了一份在线问卷。"],
      ["successful", "/səkˈsesfl/", "ADJECTIVE", "成功的（双 c 双 s）", "She was successful in her job interview.", "她的求职面试很成功。"]
    ]
  };

  /* 跟读固定句：第一句会动态替换为当前单词的例句 */
  var pronunciationSentences = [
    {
      text: "We need to find more sustainable ways to travel.",
      focus: "sustainable",
      phonetic: "/səˈsteɪnəbəl/",
      tip: "注意 sustainable 的重音在第二音节 /steɪ/，结尾的 -able 弱读为 /əbəl/。"
    },
    {
      text: "This change has had a significant impact on my daily routine.",
      focus: "significant",
      phonetic: "/sɪɡˈnɪfɪkənt/",
      tip: "significant 的重音在第二音节 /ˈnɪ/，中间的 g 几乎不发 /g/ 的爆破音。"
    },
    {
      text: "Travelling alone gave me a new perspective on life.",
      focus: "perspective",
      phonetic: "/pərˈspektɪv/",
      tip: "perspective 中 per- 要弱读 /pər/，重音在第二音节 /ˈspek/。"
    }
  ];

  /* 本地引导式追问模板，按轮次递进；{word} 会被当前单词替换。
     这是规则模板，不是大模型生成，UI 中已明确标注「本地引导」。 */
  var wordReplies = [
    "Great start! Now explain why the word “{word}” is important in your story, and add one more detail.",
    "Nice. Can you talk about a past experience where “{word}” played a key role? Try to use past tense.",
    "Good job. Imagine an IELTS Part 2 topic where “{word}” would be useful. Give one example sentence.",
    "Keep going! You can continue your story or change the situation, but try to use “{word}” naturally at least once.",
    "Well done. Try to link “{word}” to a broader topic such as education, technology or the environment."
  ];
  var generalReplies = [
    "That sounds like a meaningful change. How has this habit affected your daily routine?",
    "Great. Can you describe one challenge you faced when starting this habit, and how you solved it?",
    "Nice work. Now explain how this habit could help other people or the environment in the long term.",
    "You are doing well. Feel free to keep talking, or pick another small habit and compare it with the first one.",
    "Good. Try to summarise your point in one clear sentence, as you would in IELTS Part 3."
  ];

  window.FLUENT_DATA = {
    vocabulary: vocabulary,
    sceneKeys: Object.keys(vocabulary),
    pronunciationSentences: pronunciationSentences,
    wordReplies: wordReplies,
    generalReplies: generalReplies
  };
})();
