import { useI18n } from "./context";
import { translateBackendText } from "./backend-dictionary";
import type { Locale } from "./locales";

/**
 * Interface strings: Russian source text → [Kazakh, English, Chinese].
 *
 * Keys are typed (`TextKey`), so a call with a string that is not in this table, or a key
 * whose Russian text was edited here but not at the call site, fails type checking.
 * Backend content (dish, category and modifier names) goes through `useContent` instead.
 */
export const strings = {
  "меню и самовывоз": ["мәзір және алып кету", "menu and pickup", "菜单与自取"],
  меню: ["мәзір", "menu", "菜单"],
  Самовывоз: ["Өзімен алып кету", "Pickup", "自取"],
  Корзина: ["Себет", "Cart", "购物车"],
  "Здесь будет что-то вкусное": [
    "Мұнда дәмді тағамдар болады",
    "Something delicious belongs here",
    "这里将装满美味",
  ],
  "Выбрать блюда": ["Тағамдарды таңдау", "Choose dishes", "选择菜品"],
  "Назад к корзине": ["Себетке оралу", "Back to cart", "返回购物车"],
  "Ваше имя": ["Атыңыз", "Your name", "您的姓名"],
  Телефон: ["Телефон", "Phone number", "电话号码"],
  "Как можно скорее": ["Мүмкіндігінше тезірек", "As soon as possible", "尽快"],
  "Через 30 минут": ["30 минуттан кейін", "In 30 minutes", "30分钟后"],
  "Через 1 час": ["1 сағаттан кейін", "In 1 hour", "1小时后"],
  "ВАШ ЗАКАЗ ИЗ": ["ТАПСЫРЫС БЕРЕТІН МЕКЕМЕ", "YOUR ORDER FROM", "您的订单来自"],
  "Очистить корзину": ["Себетті тазарту", "Clear cart", "清空购物车"],
  "Добавить ещё блюда": ["Тағы тағам қосу", "Add more dishes", "添加更多菜品"],
  "Пожелания к заказу": ["Тапсырысқа қатысты өтініштер", "Order notes", "订单备注"],
  "Например, без лука": ["Мысалы, пиязсыз", "For example, no onions", "例如：不要洋葱"],
  Блюда: ["Тағамдар", "Dishes", "菜品"],
  "Скидка на самовывоз": ["Өзімен алып кетуге жеңілдік", "Pickup discount", "自取优惠"],
  Итого: ["Барлығы", "Total", "合计"],
  "К оформлению": ["Рәсімдеуге өту", "Checkout", "去结账"],
  Закрыть: ["Жабу", "Close", "关闭"],
  Добавить: ["Қосу", "Add", "添加"],
  Убрать: ["Алып тастау", "Remove", "减少"],
  "Найти блюдо в меню": ["Мәзірден тағам іздеу", "Search the menu", "搜索菜单"],
  "Поиск блюд": ["Тағамдарды іздеу", "Search dishes", "搜索菜品"],
  "Все заведения": ["Барлық мекемелер", "All restaurants", "所有餐厅"],
  "Только самовывоз": ["Тек өзімен алып кету", "Pickup only", "仅限自取"],
  "на всё меню": ["бүкіл мәзірге", "off the entire menu", "全菜单优惠"],
  "Меню заведения": ["Мекеме мәзірі", "Restaurant menu", "餐厅菜单"],
  "ВЫБИРАЙТЕ ВКУСНОЕ": ["ДӘМДІСІН ТАҢДАҢЫЗ", "FIND YOUR FAVOURITES", "挑选您的美味"],
  Меню: ["Мәзір", "Menu", "菜单"],
  Повторить: ["Қайталау", "Try again", "重试"],
  "Загружаем меню…": ["Мәзір жүктелуде…", "Loading menu…", "正在加载菜单…"],
  "Категории меню": ["Мәзір санаттары", "Menu categories", "菜单分类"],
  "Блюда не найдены": ["Тағамдар табылмады", "No dishes found", "未找到菜品"],
  "Попробуйте другой запрос или категорию.": [
    "Басқа сұранысты немесе санатты көріңіз.",
    "Try another search or category.",
    "请尝试其他关键词或分类。",
  ],
  "Каталог заведений": ["Мекемелер каталогы", "Restaurants", "餐厅目录"],
  "Выберите место для вкусного дня": [
    "Дәмді күн үшін мекеме таңдаңыз",
    "Find your next favourite place",
    "挑选今天的美味去处",
  ],
  "Открыть меню": ["Мәзірді ашу", "Explore menu", "查看菜单"],
  "Меню доступно для просмотра": ["Мәзірді көруге болады", "Browse the menu", "浏览菜单"],
  "Сейчас заведение не принимает заказы на самовывоз": [
    "Қазір мекеме алып кетуге тапсырыс қабылдамайды",
    "Pickup orders are currently unavailable",
    "暂不接受自取订单",
  ],
  "Забронировать стол": ["Үстел брондау", "Book a table", "预订餐桌"],
  "Мои заказы": ["Тапсырыстарым", "My orders", "我的订单"],
  "Моя бронь": ["Менің бронім", "My reservation", "我的预订"],
  "Выберите меню": ["Мәзір таңдаңыз", "Choose a menu", "选择菜单"],
  "Все категории": ["Барлық санаттар", "All categories", "全部分类"],
  Обязательно: ["Міндетті", "Required", "必选"],
  "Выберите от": ["Кемінде таңдаңыз", "Select at least", "至少选择"],
  до: ["дейін", "up to", "最多"],
  "Пожелания к блюду": ["Тағамға қатысты өтініштер", "Notes for this dish", "菜品备注"],
  "В корзину": ["Себетке", "Add to cart", "加入购物车"],
  Недоступно: ["Қолжетімсіз", "Unavailable", "暂不可用"],
  "Не удалось обновить данные. Попробуйте ещё раз.": [
    "Деректерді жаңарту мүмкін болмады. Қайталап көріңіз.",
    "Could not refresh data. Please try again.",
    "无法更新数据，请重试。",
  ],
  "Слишком много запросов. Подождите перед повтором.": [
    "Сұраулар тым көп. Қайталаудан бұрын күтіңіз.",
    "Too many requests. Please wait before retrying.",
    "请求过多，请稍后重试。",
  ],
  "Закажите заранее и заберите без очереди": [
    "Алдын ала тапсырыс беріп, кезексіз алып кетіңіз",
    "Order ahead and skip the line",
    "提前下单，到店免排队",
  ],
  "Скидка до {n}% на самовывоз": [
    "Алып кетуге {n}% дейін жеңілдік",
    "Up to {n}% off pickup",
    "自取最高优惠 {n}%",
  ],
  "Фильтры заведений": ["Мекеме сүзгілері", "Venue filters", "餐厅筛选"],
  "Открыто сейчас": ["Қазір ашық", "Open now", "正在营业"],
  "Со скидкой": ["Жеңілдікпен", "With discount", "有优惠"],
  "Под фильтры ничего не подходит": [
    "Сүзгілерге сәйкес мекеме жоқ",
    "No places match these filters",
    "没有符合筛选条件的餐厅",
  ],
  "Сбросить фильтры": ["Сүзгілерді тазарту", "Clear filters", "清除筛选"],
  "Только меню": ["Тек мәзір", "Menu only", "仅可浏览菜单"],
  "Ваша корзина в «{venue}»": [
    "«{venue}» мекемесіндегі себетіңіз",
    "Your cart at {venue}",
    "您在「{venue}」的购物车",
  ],
  "В корзине: {n}": ["Себетте: {n}", "In cart: {n}", "购物车中：{n}"],
  Продолжить: ["Жалғастыру", "Continue", "继续"],
  "Добавлено: {name}": ["Қосылды: {name}", "Added: {name}", "已添加：{name}"],
  "со скидкой": ["жеңілдікпен", "with discount", "已含优惠"],
  Количество: ["Саны", "Quantity", "数量"],
  "Отменить заказ #{id}?": [
    "#{id} тапсырысынан бас тартасыз ба?",
    "Cancel order #{id}?",
    "取消订单 #{id}？",
  ],
  "Отменить бронь?": ["Броньнан бас тартасыз ба?", "Cancel the reservation?", "取消预订？"],
  "Очистить корзину?": ["Себетті тазартасыз ба?", "Clear the cart?", "清空购物车？"],
  "Да, отменить": ["Иә, бас тарту", "Yes, cancel", "是的，取消"],
  "Да, очистить": ["Иә, тазарту", "Yes, clear", "是的，清空"],
  Назад: ["Артқа", "Back", "返回"],
  "Это действие нельзя отменить.": [
    "Бұл әрекетті қайтару мүмкін емес.",
    "This can’t be undone.",
    "此操作无法撤销。",
  ],
  Сегодня: ["Бүгін", "Today", "今天"],
  Завтра: ["Ертең", "Tomorrow", "明天"],
  "Выберите время": ["Уақытты таңдаңыз", "Choose a time", "选择时间"],
  Час: ["Сағат", "Hour", "小时"],
  "Нет свободного времени": ["Бос уақыт жоқ", "No times available", "暂无可选时间"],
  "Заведение закрыто в этот день": [
    "Бұл күні мекеме жабық",
    "The place is closed on this day",
    "该餐厅当天不营业",
  ],
  "Прокрутить категории назад": [
    "Санаттарды артқа айналдыру",
    "Scroll categories back",
    "向前滚动分类",
  ],
  "Прокрутить категории вперёд": [
    "Санаттарды алға айналдыру",
    "Scroll categories forward",
    "向后滚动分类",
  ],
  "Проверьте номер телефона": [
    "Телефон нөмірін тексеріңіз",
    "Check the phone number",
    "请检查电话号码",
  ],
  "Заведение пока не добавило меню": [
    "Мекеме әлі мәзір қоспаған",
    "This place hasn’t added its menu yet",
    "该餐厅尚未添加菜单",
  ],
  "Загляните позже или выберите другое заведение.": [
    "Кейінірек кіріңіз немесе басқа мекемені таңдаңыз.",
    "Check back later or choose another place.",
    "请稍后再来，或选择其他餐厅。",
  ],
  "Проверьте поля и выбранные добавки.": [
    "Өрістер мен таңдалған қоспаларды тексеріңіз.",
    "Check the fields and selected extras.",
    "请检查填写内容和加料选择。",
  ],
  "Условия изменились. Проверьте заказ и подтвердите снова.": [
    "Шарттар өзгерді. Тапсырысты тексеріп, қайта растаңыз.",
    "Details changed. Review your order and confirm again.",
    "信息已变更，请检查订单后重新确认。",
  ],
  "Сохранение в браузере недоступно. Разрешите его для оформления.": [
    "Браузерде сақтау қолжетімсіз. Тапсырыс үшін рұқсат беріңіз.",
    "Browser storage is unavailable. Enable it to place an order.",
    "浏览器存储不可用，请启用后下单。",
  ],
  "Проверяем заказ…": ["Тапсырыс тексерілуде…", "Checking your order…", "正在核对订单…"],
  "Отправляем…": ["Жіберілуде…", "Sending…", "正在提交…"],
  "Подтвердить заказ": ["Тапсырысты растау", "Place order", "确认订单"],
  "Время по часовому поясу заведения": [
    "Уақыт мекеменің уақыт белдеуіне сәйкес",
    "Time in the restaurant’s time zone",
    "时间以餐厅所在时区为准",
  ],
  "Дата и время": ["Күні мен уақыты", "Date and time", "日期和时间"],
  "Выберите будущее время": ["Болашақ уақытты таңдаңыз", "Choose a future time", "请选择未来时间"],
  "Способ оплаты": ["Төлем тәсілі", "Payment method", "支付方式"],
  "Картой при получении": ["Алып кеткенде картамен", "Card on pickup", "取餐时刷卡"],
  "Наличными при получении": ["Алып кеткенде қолма-қол", "Cash on pickup", "取餐时现金支付"],
  "Я согласен на обработку персональных данных": [
    "Жеке деректерді өңдеуге келісемін",
    "I consent to personal data processing",
    "我同意处理个人信息",
  ],
  "Политика конфиденциальности": ["Құпиялылық саясаты", "Privacy policy", "隐私政策"],
  "Заказ отправлен": ["Тапсырыс жіберілді", "Order submitted", "订单已提交"],
  "Заведение подтвердит ваш заказ": [
    "Мекеме тапсырысыңызды растайды",
    "The restaurant will confirm your order",
    "等待餐厅确认订单",
  ],
  "Принят в работу": ["Қабылданды", "Accepted", "已接单"],
  "Заказ получен": ["Тапсырыс алынды", "Collected", "已取餐"],
  Отменён: ["Бас тартылды", "Cancelled", "已取消"],
  "Отменить заказ": ["Тапсырыстан бас тарту", "Cancel order", "取消订单"],
  "Обновить статус": ["Күйін жаңарту", "Refresh status", "刷新状态"],
  "Перейти к оплате": ["Төлемге өту", "Proceed to payment", "前往支付"],
  "Оплата подтверждается заведением": [
    "Төлемді мекеме растайды",
    "Payment is confirmed by the restaurant",
    "支付状态由餐厅确认",
  ],
  "Ожидает подтверждения": ["Растауды күтуде", "Awaiting confirmation", "等待确认"],
  Подтверждена: ["Расталды", "Confirmed", "已确认"],
  "Гости за столом": ["Қонақтар үстелде", "Seated", "已入座"],
  Завершена: ["Аяқталды", "Completed", "已完成"],
  Отклонена: ["Қабылданбады", "Declined", "已拒绝"],
  Гостей: ["Қонақ саны", "Guests", "人数"],
  "Продолжительность, минут": ["Ұзақтығы, минут", "Duration, minutes", "时长（分钟）"],
  "Найти свободный стол": ["Бос үстелді табу", "Find a table", "查找空桌"],
  "Свободных мест нет": ["Бос орын жоқ", "No availability", "暂无空位"],
  Стол: ["Үстел", "Table", "餐桌"],
  "Весь VIP-зал": ["Бүкіл VIP-зал", "Entire VIP room", "整间VIP包房"],
  "План зала": ["Зал жоспары", "Floor plan", "平面图"],
  "Подтвердить бронь": ["Броньды растау", "Request reservation", "提交预订"],
  "Отменить бронь": ["Броньнан бас тарту", "Cancel reservation", "取消预订"],
  "Новая бронь": ["Жаңа бронь", "New reservation", "新建预订"],
  "Место уже занято. Выберите другое.": [
    "Орын бос емес. Басқасын таңдаңыз.",
    "This spot is taken. Please choose another.",
    "该位置已被预订，请重新选择。",
  ],
  "У вас есть активный заказ": [
    "Сізде белсенді тапсырыс бар",
    "You have an active order",
    "您有正在进行的订单",
  ],
  "Заказ не найден": ["Тапсырыс табылмады", "No order found", "未找到订单"],
  "Состав заказа": ["Тапсырыс құрамы", "Order details", "订单内容"],
  "Выберите заведение": ["Мекеме таңдаңыз", "Choose a restaurant", "选择餐厅"],
  "Личный кабинет скоро появится. Самовывоз доступен без регистрации.": [
    "Жеке кабинет жақында ашылады. Тіркелмей алып кетуге тапсырыс беруге болады.",
    "Accounts are coming soon. You can order pickup without signing in.",
    "个人中心即将上线，自取下单无需注册。",
  ],
  "Без добавок": ["Қоспасыз", "No extras", "不加料"],
  "Сбросить корзину": ["Себетті тазарту", "Clear cart", "清空购物车"],
  "Среднее оценок 4–5": [
    "4–5 бағаларының орташа мәні",
    "Average of 4–5 star ratings",
    "4至5星评分平均值",
  ],
  "Кухня подтвердила заказ": [
    "Асүй тапсырысты растады",
    "Kitchen confirmed your order",
    "厨房已确认订单",
  ],
  Адрес: ["Мекенжай", "Address", "地址"],
  "Новый заказ": ["Жаңа тапсырыс", "New order", "新订单"],
  "Обновление недоступно. Показано последнее состояние.": [
    "Жаңарту қолжетімсіз. Соңғы күй көрсетілген.",
    "Unable to refresh. Showing the last known status.",
    "无法更新，当前显示最近一次状态。",
  ],
  "Приятного отдыха!": ["Жақсы демалыңыз!", "Enjoy your visit!", "祝您用餐愉快！"],
  "Спасибо, что были у нас!": ["Келгеніңізге рақмет!", "Thank you for visiting!", "感谢您的光临！"],
  Продвигается: ["Жарнамаланған", "Promoted", "推广"],
  мин: ["мин", "min", "分钟"],
  и: ["және", "and", "和"],
  "Я даю согласие на сбор и обработку моих персональных данных сервисом Q1, а также на предоставление указанных мной данных уполномоченным сотрудникам соответствующего заведения для рассмотрения моего обращения и обратной связи со мной. Я ознакомился(ась) с":
    [
      "Мен Q1 сервисінің жеке деректерімді жинауына және өңдеуіне, сондай-ақ өтінішімді қарау және менімен байланысу үшін оларды тиісті мекеменің уәкілетті қызметкерлеріне беруіне келісемін. Мен төмендегі құжаттармен таныстым:",
      "I consent to Q1 collecting and processing my personal data and sharing the information I provide with authorized restaurant staff to review my request and contact me. I have read the",
      "我同意 Q1 收集和处理我的个人信息，并将我提供的信息交给相关门店的授权员工，以便处理我的请求并联系我。我已阅读",
    ],
  "Согласием на сбор и обработку персональных данных": [
    "Жеке деректерді жинауға және өңдеуге келісім",
    "Consent to personal data collection and processing",
    "个人信息收集与处理同意书",
  ],
  "Политикой конфиденциальности": ["Құпиялылық саясаты", "Privacy Policy", "隐私政策"],
  "Время выдачи": ["Алып кету уақыты", "Pickup time", "取餐时间"],
  "Оценить заведение": ["Мекемені бағалау", "Rate this place", "评价门店"],
  "Спасибо за отзыв!": ["Пікіріңізге рақмет!", "Thank you for your review!", "感谢您的评价！"],
  "Поделитесь впечатлениями": ["Әсеріңізбен бөлісіңіз", "Share your experience", "分享您的体验"],
  "Отправить отзыв": ["Пікір жіберу", "Send feedback", "发送反馈"],
  ТОП: ["ТОП", "TOP", "榜单"],
  "Топ заведений": ["Үздік орындар", "Top places", "热门门店"],
  "В центре внимания": ["Назарда", "Featured", "精选门店"],
  "Следующее заведение": ["Келесі орын", "Next place", "下一家"],
  "Предыдущее заведение": ["Алдыңғы орын", "Previous place", "上一家"],
  "Приостановить показ": ["Көрсетуді кідірту", "Pause slideshow", "暂停轮播"],
  "Продолжить показ": ["Көрсетуді жалғастыру", "Resume slideshow", "继续轮播"],
  "Бронь не подтверждена": ["Бронь расталмады", "Reservation declined", "预订未确认"],
  "Бронь отменена": ["Бронь тоқтатылды", "Reservation cancelled", "预订已取消"],
  "Заведение рассматривает вашу заявку. Здесь появится подтверждение.": [
    "Мекеме өтінішіңізді қарап жатыр. Растау осында көрсетіледі.",
    "The restaurant is reviewing your request. Confirmation will appear here.",
    "餐厅正在审核您的申请，确认后将在此显示。",
  ],
  "Вас ждут! Все детали визита — ниже.": [
    "Сізді күтеміз! Келу мәліметтері төменде.",
    "You're expected! Your visit details are below.",
    "期待您的到来！预订详情如下。",
  ],
  "Пусть этот вечер подарит приятные впечатления.": [
    "Бұл кеш жақсы әсер сыйласын.",
    "Wishing you a wonderful time.",
    "祝您度过愉快的时光。",
  ],
  "Будем рады новой встрече.": [
    "Қайта кездесуге қуаныштымыз.",
    "We look forward to welcoming you again.",
    "期待与您再次相见。",
  ],
  "Заведение отклонило заявку. Вы можете выбрать другое время и отправить новую.": [
    "Мекеме өтінішті қабылдамады. Басқа уақытты таңдап, жаңа өтініш жібере аласыз.",
    "The restaurant declined this request. Choose another time to make a new reservation.",
    "餐厅已拒绝此申请，您可以选择其他时间重新预订。",
  ],
  "Бронирование отменено. Вы можете запланировать новый визит.": [
    "Бронь тоқтатылды. Жаңа келуді жоспарлай аласыз.",
    "Your reservation is cancelled. You can plan a new visit.",
    "预订已取消，您可以重新安排行程。",
  ],
  "Выбрать другое время": ["Басқа уақытты таңдау", "Choose another time", "选择其他时间"],
  Дата: ["Күні", "Date", "日期"],
  Время: ["Уақыты", "Time", "时间"],
  "Выберите стол": ["Үстелді таңдаңыз", "Choose your table", "选择餐桌"],
  Доступен: ["Бос", "Available", "可预订"],
  Занят: ["Бос емес", "Unavailable", "不可预订"],
  Выбран: ["Таңдалды", "Selected", "已选择"],
  "Недостаточно мест": ["Орын жеткіліксіз", "Not enough seats", "座位不足"],
  "Детали бронирования": ["Бронь мәліметтері", "Reservation details", "预订信息"],
  "Оставьте контакты для связи с заведением": [
    "Мекемемен байланысу үшін деректеріңізді қалдырыңыз",
    "Leave your contact details for the restaurant",
    "请留下联系方式以便餐厅联系您",
  ],
  "Пожелания к визиту": ["Келуге қатысты тілектер", "Requests for your visit", "到店需求"],
  "Уменьшить схему": ["Сызбаны кішірейту", "Zoom out", "缩小平面图"],
  "Увеличить схему": ["Сызбаны үлкейту", "Zoom in", "放大平面图"],
  "Открыть схему": ["Сызбаны ашу", "Open floor plan", "打开平面图"],
  "Не удалось загрузить схему": [
    "Сызба жүктелмеді",
    "Unable to load the floor plan",
    "无法加载平面图",
  ],
  "Загружаем схему…": ["Сызба жүктелуде…", "Loading floor plan…", "正在加载平面图…"],
  "Загружаем бронирование…": ["Бронь жүктелуде…", "Loading your reservation…", "正在加载预订…"],
  "Не удалось добавить блюдо. Проверьте валюту и количество в корзине.": [
    "Тағам қосылмады. Себеттегі валюта мен санын тексеріңіз.",
    "Unable to add this item. Check the currency and quantity in your basket.",
    "无法添加菜品，请检查购物车中的币种和数量。",
  ],
  "Ищем свободные столы…": ["Бос үстелдер ізделуде…", "Finding available tables…", "正在查找空桌…"],
  "Как вам у нас?": ["Бізде қалай болды?", "How was your visit?", "您的体验如何？"],
  "Нажмите на звезду, чтобы оставить оценку": [
    "Бағалау үшін жұлдызды басыңыз",
    "Tap a star to leave your rating",
    "点击星星留下评分",
  ],
  "Ваше мнение помогает нам становиться лучше.": [
    "Пікіріңіз бізге жақсаруға көмектеседі.",
    "Your feedback helps us improve.",
    "您的反馈帮助我们做得更好。",
  ],
  "Вернуться к меню": ["Мәзірге оралу", "Back to menu", "返回菜单"],
  "Выберите оценку": ["Баға таңдаңыз", "Choose a rating", "选择评分"],
  "Очень плохо": ["Өте нашар", "Very poor", "很差"],
  Плохо: ["Нашар", "Poor", "较差"],
  Нормально: ["Орташа", "Okay", "一般"],
  Хорошо: ["Жақсы", "Good", "良好"],
  Отлично: ["Өте жақсы", "Excellent", "非常好"],
  "Мы рекомендуем": ["Біз ұсынамыз", "We recommend", "我们推荐"],
  "Сейчас закрыто": ["Қазір жабық", "Currently closed", "目前休息"],
  "Сейчас открыто": ["Қазір ашық", "Open now", "正在营业"],
  "Закроется через {n} мин": ["{n} минуттан кейін жабылады", "Closes in {n} min", "{n} 分钟后打烊"],
  "Обратная связь": ["Кері байланыс", "Feedback", "意见反馈"],
  "Если во время посещения что-то пошло не так, расскажите нам. Обращение будет передано руководству заведения.":
    [
      "Сапарыңызда бірдеңе дұрыс болмаса, бізге айтыңыз. Өтініш мекеме басшылығына жіберіледі.",
      "If something went wrong during your visit, tell us. Your feedback will be shared with the venue management.",
      "如果到店期间遇到问题，请告诉我们。您的反馈将转交餐厅管理人员。",
    ],
  "Контактные данные используются только для связи по вашему обращению.": [
    "Байланыс деректері тек өтінішіңіз бойынша хабарласу үшін пайдаланылады.",
    "Your contact details are only used to follow up on your feedback.",
    "联系方式仅用于就您的反馈与您联系。",
  ],
  "Причина обращения": ["Өтініш себебі", "Reason for feedback", "反馈原因"],
  "Выберите причину": ["Себебін таңдаңыз", "Choose a reason", "选择原因"],
  "Качество блюд": ["Тағам сапасы", "Food quality", "菜品质量"],
  Обслуживание: ["Қызмет көрсету", "Service", "服务"],
  "Время ожидания": ["Күту уақыты", "Waiting time", "等候时间"],
  Другое: ["Басқа", "Other", "其他"],
  Подробности: ["Толығырақ", "Details", "详情"],
  "Расскажите подробнее, что произошло": [
    "Не болғанын толығырақ айтып беріңіз",
    "Tell us more about what happened",
    "请详细描述发生的情况",
  ],
  "Отправить обращение": ["Өтініш жіберу", "Send feedback", "提交反馈"],
  // Catalog, header, footer and loader (ru/kk/en of the footer, language menu and loader are
  // taken verbatim from the existing Q1 frontend, guest.mindtech.kz).
  "Q1 Самовывоз — заведения Караганды": [
    "Q1 — Қарағанды мекемелері",
    "Q1 Pickup — places in Karaganda",
    "Q1 自取 — 卡拉干达餐饮场所",
  ],
  "Каталог заведений Караганды. Выберите заведение и откройте его меню в Q1.": [
    "Қарағанды мекемелерінің каталогы. Мекемені таңдап, оның мәзірін Q1‑де ашыңыз.",
    "A catalog of places in Karaganda. Choose a place and open its menu in Q1.",
    "卡拉干达餐饮场所目录。选择店铺，在 Q1 中打开它的菜单。",
  ],
  "К заведениям": ["Мекемелерге өту", "Skip to places", "跳至店铺列表"],
  "Q1 Pickup and Delivery by Mind Technology — на главную": [
    "Q1 Pickup and Delivery by Mind Technology — басты бет",
    "Q1 Pickup and Delivery by Mind Technology — home",
    "Q1 Pickup and Delivery by Mind Technology — 首页",
  ],
  "Выбрать язык": ["Тілді таңдау", "Choose language", "选择语言"],
  "Поиск заведений": ["Мекемелерді іздеу", "Search places", "搜索店铺"],
  "Поиск заведений, кухни и блюд": [
    "Мекеме, асхана немесе тағам іздеу",
    "Search places, cuisines or dishes",
    "搜索店铺、菜系或菜品",
  ],
  "Очистить поиск": ["Іздеуді тазарту", "Clear search", "清除搜索"],
  "Найдено: {n}": ["Табылды: {n}", "Found: {n}", "找到 {n} 家"],
  "Ничего не нашлось": ["Ештеңе табылмады", "Nothing found", "未找到结果"],
  "По запросу «{q}» заведений нет. Попробуйте другое название.": [
    "«{q}» сұранысы бойынша мекеме жоқ. Басқа атауды көріңіз.",
    "No places match “{q}”. Try another name.",
    "没有与“{q}”匹配的店铺，请换个名称试试。",
  ],
  "Сбросить поиск": ["Іздеуді тазарту", "Clear search", "清除搜索"],
  "в Q1": ["Q1‑де", "in Q1", "Q1"],
  "Скидка {n}% на самовывоз": ["Алып кетуге {n}% жеңілдік", "{n}% off pickup", "自取享 {n}% 优惠"],
  "Скидка {n}%": ["{n}% жеңілдік", "{n}% off", "{n}% 优惠"],
  "Загружаем заведения…": ["Мекемелер жүктелуде…", "Loading places…", "正在加载店铺…"],
  "Заведений пока нет": ["Әзірге мекемелер жоқ", "No places yet", "暂无店铺"],
  "Как только заведения Караганды подключатся, они появятся здесь.": [
    "Қарағанды мекемелері қосылғанда, олар осында пайда болады.",
    "Places in Karaganda will appear here as soon as they join.",
    "卡拉干达的店铺加入后将显示在这里。",
  ],
  "Не удалось загрузить заведения": [
    "Мекемелерді жүктеу мүмкін болмады",
    "Couldn’t load places",
    "无法加载店铺",
  ],
  "Проверьте подключение к интернету и попробуйте ещё раз.": [
    "Интернет байланысын тексеріп, қайталап көріңіз.",
    "Check your internet connection and try again.",
    "请检查网络连接后重试。",
  ],
  Документы: ["Құжаттар", "Documents", "文件"],
  "Все права защищены.": ["Барлық құқықтар қорғалған.", "All rights reserved.", "版权所有。"],
  Загрузка: ["Жүктелуде", "Loading", "加载中"],
  "Все возможности": ["Барлық мүмкіндік", "Every service", "所有服务"],
  "в одном QR": ["бір QR-кодта", "in one QR", "尽在一个二维码"],
} as const satisfies Record<string, readonly [string, string, string]>;

export type TextKey = keyof typeof strings;

const INDEX = { kk: 0, en: 1, zh: 2 } as const;

/** Values for {placeholders} in a string, e.g. `tr("В корзине: {n}", { n: 2 })`. */
export type TextParams = Record<string, string | number>;

const fill = (text: string, params?: TextParams) =>
  params ? text.replace(/\{(\w+)\}/g, (all, name: string) => String(params[name] ?? all)) : text;

export function translate(key: TextKey, locale: Locale, params?: TextParams): string {
  return fill(locale === "ru" ? key : strings[key][INDEX[locale]], params);
}

/** Typed interface strings for the current language. */
export function useT() {
  const { locale } = useI18n();
  return (key: TextKey, params?: TextParams) => translate(key, locale, params);
}

type PluralForms = { other: string } & Partial<Record<Intl.LDMLPluralRule, string>>;

/** Counted phrases: CLDR plural forms per language, {n} is the number. */
export const plurals = {
  venues: {
    ru: {
      one: "{n} заведение",
      few: "{n} заведения",
      many: "{n} заведений",
      other: "{n} заведения",
    },
    kk: { other: "{n} мекеме" },
    en: { one: "{n} place", other: "{n} places" },
    zh: { other: "{n} 家店铺" },
  },
} as const satisfies Record<string, Record<Locale, PluralForms>>;

export type PluralKey = keyof typeof plurals;

export function translatePlural(key: PluralKey, count: number, locale: Locale): string {
  const forms: PluralForms = plurals[key][locale];
  return fill(forms[new Intl.PluralRules(locale).select(count)] ?? forms.other, { n: count });
}

/** Counted phrases for the current language, e.g. `plural("venues", 5)` → "5 заведений". */
export function usePlural() {
  const { locale } = useI18n();
  return (key: PluralKey, count: number) => translatePlural(key, count, locale);
}

/** Menu content from the API (names of dishes, categories, modifiers, tags, halls). */
export function useContent() {
  const { locale } = useI18n();
  return (text: string) => translateBackendText(text, locale);
}

/**
 * Untyped lookup (interface strings, then menu content). Kept for code that builds keys
 * at runtime; prefer `useT` and `useContent`.
 */
export function useText() {
  const { locale } = useI18n();
  return (text: string) =>
    text in strings ? translate(text as TextKey, locale) : translateBackendText(text, locale);
}
