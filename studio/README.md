<a name="english"></a>

# Codex Studio

[English](#english) | [فارسی](#fa) | [العربية](#ar) | [Türkçe](#tr) | [Deutsch](#de) | [Français](#fr)

Codex Studio is a community desktop and local web client for the open-source Codex app server. OpenAI publishes the [upstream CLI](https://github.com/openai/codex) separately.

[Desktop and web releases](https://github.com/mohamadkheiry/codex/releases) · [Android releases](https://github.com/mohamadkheiry/codex-android/releases) · [Project overview](../README.md)

**[Windows installer (x64)](https://github.com/mohamadkheiry/codex/releases/download/studio-v0.3.1/Codex-Studio-0.3.1-Setup-x64.exe)** · [Linux x64](https://github.com/mohamadkheiry/codex/releases/download/studio-v0.3.1/Codex-Studio-Linux-0.3.1-x64.zip) · [Local web](https://github.com/mohamadkheiry/codex/releases/download/studio-v0.3.1/Codex-Studio-Web-0.3.1.zip) · [Android APK (ARM64)](https://github.com/mohamadkheiry/codex-android/releases/download/v0.7.0/Codex-Studio-0.7.0-arm64.apk)

Release notes · [Studio 0.3.1](https://github.com/mohamadkheiry/codex/releases/tag/studio-v0.3.1) · [Android 0.7.0](https://github.com/mohamadkheiry/codex-android/releases/tag/v0.7.0)

## Start here

Install [Codex CLI](https://github.com/openai/codex) and sign in with `codex login` if needed. The client uses your existing local CLI configuration. You can point `CODEX_BIN` at a trusted, absolute Codex executable, including one built from this fork. The client uses CLI authentication. Model weights are not bundled.

- **Windows x64** — Run the `Codex-Studio-0.3.1-Setup-x64.exe` installer for the current user, or extract a portable build and open `Codex Studio.exe`. These independent Windows builds are unsigned.
- **Linux x64** — Extract the archive while preserving Unix permissions and run `./codex-studio` from the extracted directory. Use a graphical session with support for Electron's sandbox.
- **Local web** — From the Web-Desktop archive, use Node.js 22.12 or newer and run `node server.mjs "/absolute/path/to/your/project"`. On Windows use a path such as `node server.mjs "D:\Projects\demo"`. Open [the local client](http://127.0.0.1:4317). Stop the process with Ctrl+C. The compiled web app needs no npm install.
- **macOS and other supported Electron platforms** — In the extracted Web-Desktop directory run `npm ci`, then `npm run desktop`. This uses the local OS and CPU architecture. From a repository checkout run `npm run build` first. Use `npm run pack` from a checkout to create a native package on the target OS. Signing and notarization are separate release steps.

The desktop client opens the last project or a dedicated Codex Studio folder in Documents. Use **Open** to choose another folder. Set `STUDIO_ROOT` to choose a startup directory. The web server's default when started in the repository is the parent of the studio folder. We recommend specifying a project path explicitly.

## Change the language

Open **Settings → Language** and choose English, Persian, Arabic, Turkish, German or French. On Android, choose the language before sign-in or from the account menu. This README has its own language links at the top.

## [Link a chat to Android](LINK-DEVICES.md)

**Studio 0.5.0 + Android 0.6.0** · Internet mode requires both apps to be built with the [same relay](relay/). The older downloads above support local pairing only.

1. For separate networks, choose **Internet** on the host. For a direct connection, use the same private Wi-Fi and choose **Local network**. Keep Studio open and the host awake. The host needs a working Codex account or a configured model provider. A guest can join without signing in.
2. On the host, open a chat. Choose **Link devices** on desktop or tap the QR icon on Android. Check the chat and network adapter. Select **Log in on another device**.
3. On the guest, choose **Link another device** or the QR icon, then **Scan QR code** or **Open QR image**. Compare the six digits on both screens. Choose **Codes match · Allow** on the host only if you recognize the device and both codes match.
4. The guest sees excerpts from up to 12 recent messages, then new messages from that chat. Check for private text or file contents before sharing. The host approves or declines each suggested prompt. The host's model, project, permissions and billing apply.
5. Use **Disconnect device** on the host or close the guest chat. Changing chat or project ends the link. Pair again if the connection drops.

A local QR contains an address and port. An Internet QR uses a random room ID instead. Both contain a one-time invitation and a temporary certificate fingerprint. The guest checks the TLS certificate against that fingerprint. A code expires after two minutes and a confirmed link lasts up to 30 minutes. Never publish or forward a code. Login credentials stay on the host. Pairing gives the guest no direct file access.

Only the desktop and Android Studio apps support these links. The browser client and the official Codex apps cannot join. If local pairing fails, check Wi-Fi isolation, your network adapter, VPN and firewall. Avoid public networks and port forwarding.

## Working in Studio

Choose a trusted project, select a model and reasoning effort, then type a message. Enter sends and Shift+Enter inserts a line break. Chat history comes from the chosen local folder. Pin frequently used chats or use Ctrl+K to search loaded titles. Ctrl+B toggles the sidebar. Use the plus button to attach UTF-8 text files, up to 150 KB each, six per turn. The original prompt and attachments are sent to the configured model provider when you press Send.

Sessions start in read-only mode. Choose Workspace write for edits. Standard command and file approvals are displayed one at a time. Unsupported server requests are rejected. The review panel uses Git status and a tracked diff against HEAD. It lists untracked files without their contents. Start with a clean working copy and inspect resulting changes. Settings offers light, dark and system themes. Persian text uses automatic direction detection.

## Model, reasoning and speed

Open the model control next to Send. Drag the slider or use the arrow keys to set reasoning effort. On models that offer Low, Medium, High, Extra High and Max, the fourth stop selects Extra High. Click the model name to switch models or select Ultra or Persistent when supported.

The lightning button switches between standard speed and Fast for subsequent Studio requests. Fast can increase usage. The reset arrow restores the current project's CLI defaults. Studio saves overrides in its own preferences and leaves the CLI configuration file unchanged.

## Privacy and limitations

The UI shares one codebase across web and desktop. It supports a single active turn per chat, streaming, interruption, project switching, permissions, history, file attachments and Git review. Some features of the official client, including cloud tasks, audio, browser control, plugin management and scheduled jobs, are outside the scope of Studio. The Python and TypeScript SDK fixes are in separate commits. Studio communicates with the installed CLI over stdio directly.

The HTTP server listens on IPv4 loopback, checks Host, Origin and an instance token, and does not enable CORS. It can reach projects and execute actions with your local Codex privileges. The temporary private network connection for QR pairing is separate. Use the web server only on a trusted local machine. Never expose the port through a proxy or tunnel. Remote images in chat are suppressed. The desktop shell prevents new windows and external navigation.

## Development

From this repository's `studio` directory use Node.js 22.12+ and npm.

```sh
npm ci
npm run build
npm test
node test/cli.mjs
npm start
```

The CLI integration test starts a temporary local model endpoint and Codex home. No paid inference is needed. The responsive UI test uses an isolated headless Chromium and an empty Codex home. Set `CHROME_BIN` to a Chromium executable and run `node test/ui.mjs`. Set `STUDIO_EXE` to a packaged binary and run `node test/desktop.mjs` to test the packaged shell. Set `SHOTS` to choose a screenshot directory.

Run `node test/picker.mjs` with the same Chromium configuration to verify the slider, model options and submitted parameters using a local fixture. Packaged apps are written under `out/<version>/`.

### Build a package or Windows installer

Run `npm run pack` on your target platform for the Electron package. On Windows x64, follow it with `python setup.py`. Use Python 3.11+ with NSIS 3 on PATH, or set `MAKENSIS` to the NSIS executable. The installer targets a version-specific folder under the current user's Programs directory.

### Pairing tests

Run `npm test` in the studio directory. After `npm run build`, set `CHROME_BIN` to Chromium and `STUDIO_ANDROID` to the Android source root. Run `node test/link-ui.mjs` to test the two renderers against a test provider and loopback TLS. Set `STUDIO_EXE` to a packaged binary and run `node test/link-ui.mjs --desktop` to check Electron's IPC, QR display and virtual camera. Use a disposable machine or test profile for UI tests.

### Contribute

See the [contribution guide](../docs/contributing.md) before opening a pull request. To translate this README, add a link at the top and a new `<details>` section with a unique anchor before it. Set `lang` and `dir` for the translation, keep the commands and links in sync, and include a link back to `#english`.

The repository [license](../LICENSE) and [NOTICE](../NOTICE) apply. Vite generates third-party notices under `dist` during production builds.

---

<a name="fa"></a>

<details>
<summary><strong>فارسی · برای خواندن راهنما این بخش را باز کنید</strong></summary>

<div dir="rtl" lang="fa">

## کدکس استودیو برای دسکتاپ و وب محلی

استودیو یک برنامهٔ مستقل جامعهٔ کاربری برای ارتباط با سرور متن‌باز کدکس است. [ابزار خط فرمان اصلی](https://github.com/openai/codex) را OpenAI جداگانه منتشر می‌کند.

[نسخه‌های دسکتاپ و وب](https://github.com/mohamadkheiry/codex/releases) · [نسخه‌های اندروید](https://github.com/mohamadkheiry/codex-android/releases) · [معرفی پروژه](../README.md#fa)

**[نصب‌کنندهٔ ویندوز x64](https://github.com/mohamadkheiry/codex/releases/download/studio-v0.3.1/Codex-Studio-0.3.1-Setup-x64.exe)** · [لینوکس x64](https://github.com/mohamadkheiry/codex/releases/download/studio-v0.3.1/Codex-Studio-Linux-0.3.1-x64.zip) · [وب محلی](https://github.com/mohamadkheiry/codex/releases/download/studio-v0.3.1/Codex-Studio-Web-0.3.1.zip) · [فایل APK اندروید (ARM64)](https://github.com/mohamadkheiry/codex-android/releases/download/v0.7.0/Codex-Studio-0.7.0-arm64.apk)

توضیحات انتشار · [Studio 0.3.1](https://github.com/mohamadkheiry/codex/releases/tag/studio-v0.3.1) · [Android 0.7.0](https://github.com/mohamadkheiry/codex-android/releases/tag/v0.7.0)

### راه‌اندازی

[Codex CLI](https://github.com/openai/codex) را نصب کنید و در صورت نیاز با `codex login` وارد حساب شوید. استودیو از تنظیمات و ورود ابزار خط فرمان استفاده می‌کند. اگر نسخهٔ دیگری از این ابزار را از منبعی مطمئن ساخته‌اید، مسیر کامل فایل اجرایی را در `CODEX_BIN` قرار دهید. وزن‌های مدل همراه برنامه ارائه نمی‌شوند.

- **ویندوز x64** — نصب‌کنندهٔ `Codex-Studio-0.3.1-Setup-x64.exe` را برای کاربر فعلی اجرا کنید. در نسخهٔ قابل حمل، بسته را استخراج و `Codex Studio.exe` را باز کنید. این فایل‌های ویندوز امضای دیجیتال ندارند.
- **لینوکس x64** — بسته را با حفظ مجوزهای لینوکس استخراج کنید و در همان پوشه `./codex-studio` را اجرا کنید. به محیط گرافیکی با پشتیبانی از محیط امن Electron نیاز دارید.
- **وب محلی** — در پوشهٔ استخراج‌شدهٔ Web-Desktop با Node.js نسخهٔ ۲۲٫۱۲ یا جدیدتر، `node server.mjs "/absolute/path/to/your/project"` را اجرا کنید. در ویندوز می‌توانید از `node server.mjs "D:\Projects\demo"` استفاده کنید. [برنامهٔ محلی](http://127.0.0.1:4317) را باز کنید. برای توقف سرور Ctrl+C را بزنید. بستهٔ ساخته‌شدهٔ وب به نصب وابستگی‌ها با npm نیازی ندارد.
- **مک و دیگر سیستم‌های پشتیبانی‌شده در Electron** — در پوشهٔ استخراج‌شدهٔ Web-Desktop ابتدا `npm ci` و سپس `npm run desktop` را اجرا کنید. اگر با سورس مخزن کار می‌کنید، پیش از اجرای دسکتاپ `npm run build` را هم اجرا کنید. فرمان `npm run pack` بستهٔ مناسب سیستم‌عامل و معماری رایانه را از سورس می‌سازد. امضا و تأیید رسمی بسته مراحل جداگانه‌ای دارند.

نسخهٔ دسکتاپ آخرین پروژه یا پوشهٔ اختصاصی Codex Studio در Documents را باز می‌کند. برای تغییر پوشه **Open** را بزنید. مسیر آغاز کار را می‌توانید با `STUDIO_ROOT` تعیین کنید. سرور وب هنگام اجرا از پوشهٔ مخزن، به‌طور پیش‌فرض پوشهٔ بالاتر از `studio` را انتخاب می‌کند. بهتر است مسیر پروژه را صریح وارد کنید.

### تغییر زبان

در **تنظیمات ← زبان** فارسی، انگلیسی، عربی، ترکی، آلمانی یا فرانسوی را انتخاب کنید. در اندروید این گزینه پیش از ورود یا در منوی حساب قرار دارد. زبان این راهنما را با پیوندهای بالای همین صفحه انتخاب کنید.

### [اتصال یک گفت‌وگو به اندروید](LINK-DEVICES.md)

**Studio 0.5.0 + Android 0.6.0** · برای اتصال اینترنتی، هر دو برنامه باید با نشانی [یک سرور واسط](relay/) ساخته شوند. نسخه‌های قدیمی پیوندهای بالا فقط اتصال محلی دارند.

۱. برای اتصال از دو شبکهٔ متفاوت، روی میزبان «اینترنت» را انتخاب کنید. برای اتصال مستقیم، هر دو دستگاه را به یک وای‌فای خصوصی وصل کنید و «شبکهٔ محلی» را بزنید. برنامه را روی میزبان باز نگه دارید و اجازه ندهید دستگاه به خواب برود. میزبان باید حساب فعال کدکس یا سرویس مدل تنظیم‌شده داشته باشد. مهمان می‌تواند بدون ورود به حساب متصل شود.

۲. روی میزبان گفت‌وگو را باز کنید. در دسکتاپ **Link devices** و در اندروید نماد QR را بزنید. عنوان گفت‌وگو و نشانی شبکه را بررسی کنید و **Log in on another device** را انتخاب کنید.

۳. روی دستگاه مهمان **Link another device** یا نماد QR را بزنید. با **Scan QR code** کد را اسکن کنید یا از **Open QR image** برای انتخاب تصویر استفاده کنید. عدد شش‌رقمی دو صفحه را مقایسه کنید. فقط اگر دستگاه را می‌شناسید و دو عدد یکسان‌اند، روی میزبان **Codes match · Allow** را بزنید.

۴. مهمان گزیده‌ای از حداکثر ۱۲ پیام اخیر و سپس پیام‌های تازهٔ همان گفت‌وگو را می‌بیند. پیش از اشتراک‌گذاری، متن و محتوای فایل‌ها را از نظر محرمانگی بررسی کنید. میزبان هر پیام پیشنهادی را تأیید یا رد می‌کند. مدل، پروژه، مجوزها و هزینه‌ها به حساب میزبان مربوط می‌شوند.

۵. روی میزبان **Disconnect device** را بزنید یا گفت‌وگو را روی دستگاه مهمان ببندید. با تغییر گفت‌وگو یا پروژه اتصال پایان می‌یابد. اگر ارتباط قطع شد، دوباره متصل شوید.

در کد محلی، نشانی و درگاه و در کد اینترنتی، شناسهٔ تصادفی اتصال قرار دارد. هر دو کد شامل دعوت‌نامهٔ یک‌بارمصرف و اثر انگشت گواهی موقت هستند. دستگاه مهمان گواهی TLS را با این اثر انگشت بررسی می‌کند. کد دو دقیقه و اتصال تأییدشده حداکثر ۳۰ دقیقه اعتبار دارد. کد را منتشر نکنید و برای دیگران نفرستید. اطلاعات ورود روی میزبان می‌ماند و مهمان به فایل‌ها دسترسی مستقیم ندارد.

فقط برنامه‌های دسکتاپ و اندروید استودیو از این اتصال پشتیبانی می‌کنند. نسخهٔ مرورگر و برنامه‌های رسمی کدکس نمی‌توانند به آن وصل شوند. در صورت بروز مشکل در اتصال محلی، جداسازی دستگاه‌ها در وای‌فای، رابط شبکه، VPN و دیوار آتش را بررسی کنید. از شبکهٔ عمومی و باز کردن درگاه رو به اینترنت پرهیز کنید.

### کار با پروژه

یک پوشهٔ مطمئن باز کنید، مدل و سطح استدلال را انتخاب کنید و پیام بنویسید. Enter برای ارسال و Shift+Enter برای رفتن به خط بعدی است. تاریخچه مربوط به پوشهٔ انتخابی است. گفت‌وگوها را سنجاق کنید یا با Ctrl+K در عنوان‌های بارگذاری‌شده جست‌وجو کنید. Ctrl+B نوار کناری را نشان می‌دهد یا پنهان می‌کند. با **+** می‌توانید در هر نوبت تا شش فایل متنی UTF-8 با حجم حداکثر ۱۵۰ کیلوبایت برای هر فایل پیوست کنید. با ارسال پیام، متن و پیوست‌ها به سرویس مدل انتخابی شما فرستاده می‌شوند.

گفت‌وگو در حالت فقط خواندنی (**Read only**) آغاز می‌شود. برای ویرایش **Workspace write** را انتخاب کنید. درخواست‌های پشتیبانی‌شدهٔ فرمان و تغییر فایل یکی‌یکی نشان داده می‌شوند و درخواست‌های پشتیبانی‌نشده رد می‌شوند. بخش بازبینی با استفاده از وضعیت Git، تفاوت فایل‌های ثبت‌شده با HEAD را نشان می‌دهد. برای فایل‌های ثبت‌نشده فقط نام فایل نمایش داده می‌شود. بهتر است با پروژه‌ای بدون تغییرات ثبت‌نشده شروع کنید و نتیجه را بازبینی کنید. در تنظیمات، ظاهر روشن، تیره یا هماهنگ با سیستم را انتخاب کنید. جهت متن فارسی به‌صورت خودکار تشخیص داده می‌شود.

### مدل، استدلال و سرعت

کنترل مدل را کنار دکمهٔ ارسال باز کنید. سطح استدلال را با نوار لغزنده یا کلیدهای جهت تغییر دهید. در مدل‌هایی با سطوح Low،‏ Medium،‏ High،‏ Extra High و Max، نقطهٔ چهارم مربوط به Extra High است. با انتخاب نام مدل می‌توانید مدل را تغییر دهید و در صورت پشتیبانی از Ultra یا Persistent استفاده کنید.

نماد برق سرعت استاندارد و **Fast** را برای درخواست‌های بعدی تغییر می‌دهد. حالت سریع ممکن است مصرف بیشتری داشته باشد. پیکان بازنشانی تنظیمات پیش‌فرض ابزار خط فرمان پروژهٔ فعلی را برمی‌گرداند. استودیو انتخاب‌های شما را جداگانه نگه می‌دارد و فایل تنظیمات ابزار خط فرمان را تغییر نمی‌دهد.

### حریم خصوصی و محدودیت‌ها

وب و دسکتاپ کد مشترک دارند. در هر چت می‌توان یک درخواست فعال داشت، پاسخ را تدریجی دید، کار را متوقف کرد، پروژه را تغییر داد و از مجوزها، تاریخچه، پیوست و بازبینی Git استفاده کرد. کارهای ابری، صدا، کنترل مرورگر، مدیریت افزونه‌ها و زمان‌بندی در این نسخه پشتیبانی نمی‌شوند. اصلاحات کتابخانه‌های پایتون و تایپ‌اسکریپت در تغییرات جداگانه ثبت شده‌اند. استودیو با ورودی و خروجی استاندارد به ابزار خط فرمان نصب‌شده وصل می‌شود.

سرور HTTP فقط روی IPv4 محلی گوش می‌دهد. مقدار Host و Origin و شناسهٔ مخصوص اجرا را کنترل می‌کند و CORS را فعال نمی‌کند. اتصال موقت QR از این سرور جداست. سرور با مجوزهای محلی کدکس به پروژه‌ها و اجرای عملیات دسترسی دارد. آن را فقط روی رایانهٔ مطمئن اجرا کنید و هرگز درگاه را از طریق پراکسی یا تونل در دسترس دیگران نگذارید. تصاویر خارجی در چت بارگیری نمی‌شوند. برنامهٔ دسکتاپ از باز شدن پنجره‌های جدید و رفتن به نشانی‌های خارجی جلوگیری می‌کند.

### توسعه و آزمون

با Node.js نسخهٔ ۲۲٫۱۲ یا جدیدتر و npm از پوشهٔ `studio` مخزن شروع کنید.

<div dir="ltr">

```sh
npm ci
npm run build
npm test
node test/cli.mjs
npm start
```

</div>

آزمون یکپارچگی ابزار خط فرمان از سرویس آزمایشی مدل و پوشهٔ موقت تنظیمات کدکس استفاده می‌کند و به درخواست پولی نیاز ندارد. برای آزمون رابط، `CHROME_BIN` را به فایل اجرایی Chromium تنظیم کنید و `node test/ui.mjs` را در مرورگر جداگانه و بدون پنجره با پوشهٔ تنظیمات خالی اجرا کنید. با همین تنظیمات، `node test/picker.mjs` نوار لغزنده، گزینه‌های مدل و پارامترهای ارسالی را بررسی می‌کند. برای آزمون برنامهٔ بسته‌بندی‌شده، مسیر اجرایی آن را در `STUDIO_EXE` قرار دهید و `node test/desktop.mjs` را اجرا کنید. متغیر `SHOTS` پوشهٔ تصاویر را تعیین می‌کند.

### ساخت بسته و نصب‌کنندهٔ ویندوز

روی سیستم مقصد `npm run pack` را اجرا کنید. خروجی در `out/<version>/` است. در ویندوز x64 سپس `python setup.py` را با Python نسخهٔ ۳٫۱۱ یا جدیدتر اجرا کنید. NSIS نسخهٔ ۳ باید در PATH باشد یا مسیر فایل اجرایی را در `MAKENSIS` بگذارید. برنامه در زیرپوشهٔ مخصوص نسخه در Programs کاربر جاری نصب می‌شود.

### آزمون اتصال دستگاه‌ها

در پوشهٔ `studio` فرمان `npm test` را اجرا کنید. پس از `npm run build`، مسیر Chromium و ریشهٔ سورس اندروید را به‌ترتیب در `CHROME_BIN` و `STUDIO_ANDROID` بگذارید. فرمان `node test/link-ui.mjs` هر دو رابط را با سرویس آزمایشی و TLS محلی بررسی می‌کند. برای بررسی ارتباط داخلی Electron، نمایش QR و دوربین مجازی، `STUDIO_EXE` را به برنامهٔ بسته‌بندی‌شده تنظیم و `node test/link-ui.mjs --desktop` را اجرا کنید. از محیط یا حساب آزمایشی جداگانه استفاده کنید.

### مشارکت

پیش از ارسال درخواست ادغام [راهنمای مشارکت](../docs/contributing.md) را بخوانید. برای افزودن زبان به همین راهنما، پیوند آن را در بالای فایل بگذارید و یک بخش `<details>` با نشانهٔ پیوند یکتا پیش از آن بسازید. زبان و جهت متن را با `lang` و `dir` مشخص کنید. فرمان‌ها و پیوندها را همگام نگه دارید و پیوند بازگشت به `#english` را هم اضافه کنید.

[مجوز](../LICENSE) و [NOTICE](../NOTICE) مخزن برای استودیو هم معتبرند. Vite در زمان ساخت نهایی، اطلاعیه‌های وابستگی‌های دیگر را در `dist` قرار می‌دهد.

[↑ بازگشت به متن انگلیسی](#english)

</div>

</details>

<a name="ar"></a>

<details>
<summary><strong>العربية · افتح الدليل بالعربية</strong></summary>

<div dir="rtl" lang="ar">

## كدكس ستوديو لسطح المكتب والويب المحلي

Studio واجهة مستقلة يطوّرها المجتمع لخادم كدكس مفتوح المصدر. تنشر OpenAI [أداة سطر الأوامر الأصلية](https://github.com/openai/codex) بشكل منفصل.

[إصدارات سطح المكتب والويب](https://github.com/mohamadkheiry/codex/releases) · [إصدارات أندرويد](https://github.com/mohamadkheiry/codex-android/releases) · [نبذة عن المشروع](../README.md#ar)

**[مثبّت ويندوز x64](https://github.com/mohamadkheiry/codex/releases/download/studio-v0.3.1/Codex-Studio-0.3.1-Setup-x64.exe)** · [لينكس x64](https://github.com/mohamadkheiry/codex/releases/download/studio-v0.3.1/Codex-Studio-Linux-0.3.1-x64.zip) · [الويب المحلي](https://github.com/mohamadkheiry/codex/releases/download/studio-v0.3.1/Codex-Studio-Web-0.3.1.zip) · [ملف APK لأندرويد (ARM64)](https://github.com/mohamadkheiry/codex-android/releases/download/v0.7.0/Codex-Studio-0.7.0-arm64.apk)

ملاحظات الإصدار · [Studio 0.3.1](https://github.com/mohamadkheiry/codex/releases/tag/studio-v0.3.1) · [Android 0.7.0](https://github.com/mohamadkheiry/codex-android/releases/tag/v0.7.0)

### بدء الاستخدام

ثبّت [Codex CLI](https://github.com/openai/codex) وسجّل الدخول عند الحاجة باستخدام `codex login`. يستعمل Studio إعدادات الأداة المحلية وبيانات الدخول المسجّلة فيها. لتحديد ملف تنفيذي موثوق، بما في ذلك نسخة بنيتها من هذا المستودع، عيّن مساره المطلق في `CODEX_BIN`. لا تتضمن الحزمة أوزان النموذج.

- **Windows x64** — شغّل `Codex-Studio-0.3.1-Setup-x64.exe` لتثبيت التطبيق للمستخدم الحالي، أو فك ضغط الحزمة المحمولة وافتح `Codex Studio.exe`. لا تحمل حزم ويندوز هذه توقيعًا رقميًا.
- **Linux x64** — فك الضغط مع الحفاظ على أذونات يونكس، ثم شغّل `./codex-studio` من المجلد الناتج ضمن جلسة رسومية تدعم عزل Electron.
- **الويب المحلي** — من مجلد Web-Desktop بعد فك الضغط شغّل `node server.mjs "/absolute/path/to/your/project"` باستخدام Node.js بالإصدار 22.12 أو أحدث. على ويندوز استعمل مثلًا `node server.mjs "D:\Projects\demo"`. افتح [التطبيق المحلي](http://127.0.0.1:4317). أوقف الخادم باستخدام Ctrl+C. لا تتطلب نسخة الويب الجاهزة تثبيت حزم npm.
- **macOS والمنصات الأخرى التي يدعمها Electron** — في مجلد Web-Desktop شغّل `npm ci` ثم `npm run desktop`. عند العمل من المصدر، شغّل `npm run build` قبل تشغيل التطبيق. ينشئ `npm run pack` حزمة تناسب نظام التشغيل والمعالج على جهاز البناء. التوقيع وتوثيق الحزمة مرحلتان منفصلتان.

يفتح التطبيق آخر مشروع أو مجلد Codex Studio المخصص ضمن المستندات. لاختيار مجلد آخر استخدم **Open**. يحدّد `STUDIO_ROOT` مجلد البداية. عند التشغيل من مجلد `studio` يتخذ خادم الويب المجلد الأب مشروعًا افتراضيًا. يفضّل تحديد مسار المشروع صراحة.

### تغيير اللغة

اختر **الإعدادات ← اللغة** في نسخة سطح المكتب أو الويب. على أندرويد، اختر اللغة قبل تسجيل الدخول أو من قائمة الحساب. اللغات المتاحة هي العربية والفارسية والإنجليزية والتركية والألمانية والفرنسية. لتغيير لغة هذا الدليل استخدم الروابط في أعلاه.

### [ربط محادثة بجهاز آخر](LINK-DEVICES.md)

**Studio 0.5.0 + Android 0.6.0** · يتطلب الربط عبر الإنترنت بناء التطبيقين بعنوان [الخادم الوسيط نفسه](relay/). تدعم التنزيلات القديمة أعلاه الربط المحلي فقط.

١. عند استخدام شبكتين مختلفتين اختر «الإنترنت» على الجهاز المضيف. للربط المباشر اختر «الشبكة المحلية» واتصل بالشبكة الخاصة نفسها. أبقِ Studio مفتوحًا ولا تدع الجهاز المضيف يدخل وضع السكون. يحتاج المضيف إلى تسجيل دخول صالح في كدكس أو مزوّد نموذج مُعدّ مسبقًا. يستطيع الضيف الانضمام من دون حساب.

٢. افتح المحادثة على المضيف. اختر **Link devices** على سطح المكتب أو اضغط رمز QR على أندرويد. تحقّق من اسم المحادثة ومحوّل الشبكة ثم اختر **Log in on another device**.

٣. على جهاز الضيف، اختر **Link another device** أو رمز QR ثم **Scan QR code** أو **Open QR image**. قارن الأرقام الستة على الشاشتين. لا تضغط **Codes match · Allow** على المضيف إلا إذا كنت تعرف الجهاز وتطابق الرقمان.

٤. يرى الضيف مقتطفات من آخر ١٢ رسالة على الأكثر ثم الرسائل الجديدة في المحادثة. راجع النصوص ومحتوى الملفات قبل المشاركة. للمضيف قبول كل رسالة يقترحها الضيف أو رفضها. يُستخدم نموذج المضيف ومشروعه وصلاحياته، وتُحتسب التكلفة على حسابه.

٥. اختر **Disconnect device** على المضيف أو أغلق المحادثة على جهاز الضيف. ينتهي الاتصال عند تغيير المحادثة أو المشروع. أعد الربط عند انقطاع الاتصال.

يحمل الرمز المحلي عنوانًا ومنفذًا ويحمل رمز الإنترنت معرّفًا عشوائيًا. يحتوي كلاهما على دعوة لمرة واحدة وبصمة شهادة مؤقتة. يتحقّق جهاز الضيف من شهادة TLS بمطابقتها مع البصمة. تنتهي الدعوة بعد دقيقتين ويستمر الاتصال المؤكَّد ٣٠ دقيقة كحد أقصى. لا تنشر الرمز ولا ترسله إلى أحد. تبقى بيانات الدخول على المضيف ولا يحصل الضيف على وصول مباشر إلى الملفات.

يتوفر الربط بين تطبيقي Studio لسطح المكتب وأندرويد فقط. لا تدعمه نسخة الويب ولا تطبيقات كدكس الرسمية. عند تعذّر الربط المحلي، افحص عزل الأجهزة على شبكة Wi-Fi والمحوّل المختار وVPN وجدار الحماية. تجنب الشبكات العامة وإعادة توجيه المنافذ.

### العمل في Studio

اختر مشروعًا موثوقًا وحدّد النموذج ومستوى الاستدلال ثم اكتب رسالتك. يرسل Enter الرسالة ويضيف Shift+Enter سطرًا. يتبع السجل المجلد المختار. ثبّت المحادثات المتكررة أو ابحث في العناوين المحمّلة باستخدام Ctrl+K. يبدّل Ctrl+B ظهور الشريط الجانبي. من زر **+** أرفق حتى ستة ملفات نصية UTF-8 لكل رسالة، بحد ١٥٠ كيلوبايت لكل ملف. يتلقى مزوّد النموذج الرسالة والمرفقات عند الإرسال.

تبدأ الجلسات في وضع القراءة فقط **Read only**. اختر **Workspace write** للسماح بالتحرير. يعرض التطبيق طلبات الإذن بتنفيذ الأوامر وتعديل الملفات واحدًا تلو الآخر ويرفض الطلبات غير المدعومة. تعرض لوحة المراجعة حالة Git وفروق الملفات المتتبعة مقارنةً بـ HEAD، وأسماء الملفات غير المتتبعة دون محتواها. ابدأ بنسخة عمل نظيفة وراجع التغييرات. اختر مظهرًا فاتحًا أو داكنًا أو تابعًا للنظام في الإعدادات. يتعرّف التطبيق تلقائيًا على اتجاه النص الفارسي.

### النموذج والاستدلال والسرعة

افتح أداة النموذج بجانب الإرسال. اسحب شريط التمرير أو استخدم الأسهم لاختيار مستوى الاستدلال. في النماذج ذات المستويات Low وMedium وHigh وExtra High وMax، النقطة الرابعة تختار Extra High. اضغط اسم النموذج لتغييره أو اختر Ultra أو Persistent إذا كانا متاحين.

يبدّل رمز البرق بين السرعة العادية وFast للطلبات اللاحقة. قد يستهلك الوضع السريع قدرًا أكبر من حصتك. يعيد سهم التراجع الإعدادات الافتراضية لأداة سطر الأوامر الخاصة بالمشروع الحالي. يحفظ Studio خياراتك في تفضيلاته ويترك ملف إعدادات الأداة كما هو.

### الخصوصية والحدود

يشترك تطبيق سطح المكتب ونسخة الويب في الشيفرة. يدعم Studio طلبًا نشطًا واحدًا في كل محادثة، وعرض الإجابة تدريجيًا وإيقافها، وتبديل المشاريع والأذونات والسجل والمرفقات ومراجعة Git. لا يشمل المهام السحابية والصوت والتحكم بالمتصفح وإدارة الإضافات والمهام المجدولة. إصلاحات حزمتي Python وTypeScript في تغييرات مستقلة. يتواصل Studio مع CLI المثبّت عبر الإدخال والإخراج القياسيين.

يستمع خادم HTTP على عنوان IPv4 المحلي للحاسوب فقط. يتحقق من Host وOrigin ورمز خاص بكل تشغيل ولا يفعّل CORS. اتصال QR الخاص المؤقت منفصل عنه. يستطيع الخادم الوصول إلى المشاريع والعمل بصلاحيات كدكس المحلية. استخدمه على جهاز موثوق ولا تعرض المنفذ عبر خادم وسيط أو نفق. يمنع Studio الصور البعيدة في المحادثات، ويمنع تطبيق سطح المكتب فتح نوافذ جديدة والانتقال إلى مواقع خارجية.

### التطوير والاختبار

استخدم Node.js بالإصدار 22.12 أو أحدث مع npm في مجلد `studio`.

<div dir="ltr">

```sh
npm ci
npm run build
npm test
node test/cli.mjs
npm start
```

</div>

يستخدم اختبار CLI خدمة محلية مؤقتة ومجلد إعدادات مستقلًا لكدكس من دون استدلال مدفوع. لاختبار الواجهة في Chromium معزول يعمل دون نافذة وبإعدادات كدكس فارغة، عيّن `CHROME_BIN` إلى ملف Chromium التنفيذي وشغّل `node test/ui.mjs`. اختبر الشريط والنماذج والقيم المرسلة عبر `node test/picker.mjs` بالإعداد نفسه. لاختبار التطبيق بعد التغليف عيّن `STUDIO_EXE` إلى ملفه التنفيذي وشغّل `node test/desktop.mjs`. يحدّد `SHOTS` مجلد لقطات الشاشة.

### إنشاء الحزم ومثبّت ويندوز

شغّل `npm run pack` على النظام المطلوب. تجد الحزم في `out/<version>/`. على ويندوز x64 تابع بتنفيذ `python setup.py` مستخدمًا Python 3.11 أو أحدث وNSIS 3 في PATH، أو ضع مسار ملف NSIS في `MAKENSIS`. يستخدم المثبّت مجلدًا خاصًا بالإصدار ضمن Programs للمستخدم الحالي.

### اختبار ربط الأجهزة

نفّذ `npm test` داخل `studio`. بعد `npm run build` عيّن `CHROME_BIN` إلى Chromium و`STUDIO_ANDROID` إلى جذر مصدر أندرويد. شغّل `node test/link-ui.mjs` لاختبار الواجهتين مع مزوّد تجريبي واتصال TLS محلي. عيّن `STUDIO_EXE` إلى البرنامج المجمّع وشغّل `node test/link-ui.mjs --desktop` للتحقق من الاتصال بين عمليات Electron وعرض QR والكاميرا الافتراضية. استخدم جهازًا أو ملف مستخدم مخصصًا للتجارب.

### المساهمة والترجمة

اقرأ [دليل المساهمة](../docs/contributing.md) قبل إرسال طلب دمج.

لإضافة لغة إلى هذا الملف، ضع رابطًا في الأعلى ثم أضف قسمًا جديدًا بعنصر `<details>` تسبقه علامة انتقال فريدة. عيّن `lang` و`dir` بما يلائم اللغة، وراجِع الأوامر والروابط عند كل تحديث وأضف رابط عودة إلى `#english`.

يسري [ترخيص المستودع](../LICENSE) وملف [NOTICE](../NOTICE). ينشئ Vite إشعارات الأطراف الأخرى في `dist` عند بناء النسخة النهائية.

[↑ العودة إلى النسخة الإنجليزية](#english)

</div>

</details>

<a name="tr"></a>

<details>
<summary><strong>Türkçe · Türkçe kılavuzu aç</strong></summary>

<div dir="ltr" lang="tr">

## Masaüstü ve yerel web için Codex Studio

Studio, açık kaynaklı Codex uygulama sunucusuyla çalışan bağımsız bir topluluk istemcisidir. OpenAI [özgün komut satırı aracını](https://github.com/openai/codex) ayrıca yayımlar.

[Masaüstü ve web sürümleri](https://github.com/mohamadkheiry/codex/releases) · [Android sürümleri](https://github.com/mohamadkheiry/codex-android/releases) · [Projeye genel bakış](../README.md#tr)

**[Windows yükleyicisi (x64)](https://github.com/mohamadkheiry/codex/releases/download/studio-v0.3.1/Codex-Studio-0.3.1-Setup-x64.exe)** · [Linux x64](https://github.com/mohamadkheiry/codex/releases/download/studio-v0.3.1/Codex-Studio-Linux-0.3.1-x64.zip) · [Yerel web](https://github.com/mohamadkheiry/codex/releases/download/studio-v0.3.1/Codex-Studio-Web-0.3.1.zip) · [Android APK (ARM64)](https://github.com/mohamadkheiry/codex-android/releases/download/v0.7.0/Codex-Studio-0.7.0-arm64.apk)

Sürüm notları · [Studio 0.3.1](https://github.com/mohamadkheiry/codex/releases/tag/studio-v0.3.1) · [Android 0.7.0](https://github.com/mohamadkheiry/codex-android/releases/tag/v0.7.0)

### Başlangıç

[Codex CLI](https://github.com/openai/codex) kurun, gerekiyorsa `codex login` ile oturum açın. Studio CLI’ın yerel ayarlarını ve oturumunu kullanır. Bu çataldan derlediğiniz sürüm dâhil, güvendiğiniz bir çalıştırılabilir dosyanın tam yolunu `CODEX_BIN` ile belirtebilirsiniz. Model ağırlıkları pakete dâhil değildir.

- **Windows x64** — Geçerli kullanıcı için `Codex-Studio-0.3.1-Setup-x64.exe` yükleyicisini çalıştırın veya taşınabilir paketi çıkarıp `Codex Studio.exe` dosyasını açın. Bu Windows paketlerinin dijital imzası yoktur.
- **Linux x64** — Unix izinlerini koruyarak arşivi çıkarın. Çıkan dizinde `./codex-studio` komutunu çalıştırın. Electron’un korumalı alanını destekleyen grafik oturum kullanın.
- **Yerel web** — Çıkardığınız Web-Desktop dizininde Node.js 22.12 veya üzeriyle `node server.mjs "/absolute/path/to/your/project"` komutunu çalıştırın. Windows’ta örneğin `node server.mjs "D:\Projects\demo"` kullanın. [Yerel uygulamayı](http://127.0.0.1:4317) açın. Sunucuyu Ctrl+C ile durdurun. Derlenmiş web uygulaması npm kurulumu gerektirmez.
- **macOS ve Electron’un desteklediği diğer platformlar** — Web-Desktop dizininde `npm ci` ve ardından `npm run desktop` çalıştırın. Kaynak koddan çalıştırırken masaüstü uygulamasını başlatmadan önce `npm run build` kullanın. Hedef sistemde `npm run pack` komutu yerel işletim sistemi ve işlemci için bir paket üretir. İmzalama ve Apple onayı ayrı işlemlerdir.

Masaüstü istemcisi son projeyi veya Belgeler’deki Codex Studio klasörünü açar. Başka klasör için **Open** seçeneğini kullanın. Başlangıç dizinini `STUDIO_ROOT` ile ayarlayabilirsiniz. Depodaki `studio` dizininden çalıştırıldığında web sunucusu bir üst dizini kullanır. Proje yolunu açıkça belirtmenizi öneririz.

### Dil seçimi

Masaüstünde veya web’de **Ayarlar → Dil** yolunu izleyin. Android’de oturum açmadan önce veya hesap menüsünden dil seçebilirsiniz. İngilizce, Farsça, Arapça, Türkçe, Almanca ve Fransızca desteklenir. Bu kılavuzun dilini sayfanın başındaki bağlantılarla değiştirebilirsiniz.

### [Bir sohbeti başka bir cihaza bağlama](LINK-DEVICES.md)

**Studio 0.5.0 + Android 0.6.0** · İnternet için iki uygulama [aynı aktarma sunucusuyla](relay/) derlenmelidir. Yukarıdaki eski sürümler yalnızca yerel bağlantıyı destekler.

1. Farklı ağlarda ana cihazda **İnternet** seçeneğini kullanın. Doğrudan bağlantı için aynı özel Wi-Fi ağına bağlanıp **Yerel ağ** seçeneğini seçin. Ana cihazı uyanık, Studio’yu açık tutun. Ana cihazda Codex oturumu açık veya model sağlayıcısı yapılandırılmış olmalıdır. Konuk oturum açmadan katılabilir.
2. Ana cihazda bir sohbet açın. Masaüstünde **Link devices** seçeneğine, Android’de QR simgesine dokunun. Sohbeti ve ağ bağdaştırıcısını kontrol edin. **Log in on another device** seçeneğini seçin.
3. Konuk cihazda **Link another device** seçeneğine veya QR simgesine, ardından **Scan QR code** ya da **Open QR image** seçeneğine dokunun. İki ekrandaki altı basamağı karşılaştırın. Yalnızca tanıdığınız bir cihazsa ve kodlar aynıysa ana cihazda **Codes match · Allow** düğmesine basın.
4. Konuk son 12 iletiden kısa alıntılar ve ardından bu sohbetin yeni iletilerini görür. Paylaşmadan önce özel metinleri ve dosya içeriklerini kontrol edin. Ana cihazdaki kullanıcı her öneriyi ayrı ayrı onaylar veya reddeder. Ana cihazın modeli, projesi ve izinleri kullanılır. Ücretler ana hesaba yansır.
5. Ana cihazda **Disconnect device** seçeneğini kullanın veya konuk cihazdaki sohbeti kapatın. Sohbeti ya da projeyi değiştirmek bağlantıyı sonlandırır. Bağlantı kesilirse yeniden eşleştirin.

Yerel QR kodunda adres ve bağlantı noktası, İnternet kodunda rastgele bir oda kimliği bulunur. İkisi de tek kullanımlık davet ve geçici sertifikanın parmak izini içerir. Konuk bu parmak iziyle TLS sertifikasını doğrular. Davet iki dakika, onaylanan bağlantı en fazla 30 dakika geçerlidir. Kodu yayımlamayın veya başkasına iletmeyin. Oturum bilgileri ana cihazda kalır. Konuk dosyalara doğrudan erişemez.

Yalnızca Studio’nun masaüstü ve Android uygulamaları eşleştirilebilir. Tarayıcı sürümü ve resmî Codex uygulamaları bu bağlantıya katılamaz. Sorun çıkarsa Wi-Fi istemci yalıtımını, ağ bağdaştırıcısını, VPN ve güvenlik duvarını kontrol edin. Genel ağlardan ve bağlantı noktası yönlendirmeden kaçının.

### Studio ile çalışma

Güvenilir bir proje açın, modeli ve akıl yürütme düzeyini seçip iletinizi yazın. Enter gönderir, Shift+Enter yeni satır ekler. Geçmiş seçilen klasöre aittir. Sohbetleri sabitleyin veya yüklenmiş başlıklarda Ctrl+K ile arama yapın. Ctrl+B kenar çubuğunu açıp kapatır. **+** düğmesiyle her iletide en fazla altı UTF-8 metin dosyası ekleyebilirsiniz. Her dosya en çok 150 KB olabilir. Gönderdiğinizde ileti ve ekler seçtiğiniz model sağlayıcısına iletilir.

Oturumlar **Read only** modunda açılır. Düzenleme için **Workspace write** seçin. Komut ve dosya izinleri birer birer gösterilir. Desteklenmeyen istekler reddedilir. İnceleme paneli Git durumunu, izlenen dosyaların HEAD ile farklarını ve izlenmeyen dosyaların yalnızca adlarını gösterir. Temiz bir çalışma kopyasıyla başlayın ve değişiklikleri gözden geçirin. Ayarlarda açık, koyu veya sistem temasını seçin. Farsça metnin yönü otomatik algılanır.

### Model, akıl yürütme ve hız

Gönder düğmesinin yanındaki model denetimini açın. Kaydırıcı veya ok tuşlarıyla akıl yürütme düzeyini ayarlayın. Low, Medium, High, Extra High ve Max düzeylerini sunan modellerde dördüncü konum Extra High’dır. Modeli değiştirmek ya da destekleniyorsa Ultra veya Persistent seçmek için model adına dokunun.

Şimşek düğmesi sonraki isteklerde standart hız ve Fast arasında geçiş yapar. Fast daha fazla kota tüketebilir. Sıfırlama oku geçerli projenin CLI varsayılanlarını geri getirir. Studio tercihlerinizi kendi ayarlarına kaydeder ve CLI yapılandırma dosyasını değiştirmez.

### Gizlilik ve sınırlar

Masaüstü ve web ortak bir kod tabanı kullanır. Sohbet başına tek etkin istek, yanıtı geldikçe görüntüleme, durdurma, proje değiştirme, izinler, geçmiş, ekler ve Git incelemesi desteklenir. Bulut görevleri, ses, tarayıcı denetimi, eklenti yönetimi ve zamanlanmış işler kapsam dışındadır. Python ve TypeScript SDK düzeltmeleri ayrı değişikliklerde yer alır. Studio yüklü CLI ile standart giriş ve çıkış üzerinden iletişim kurar.

HTTP sunucusu yalnızca yerel IPv4 geri döngü adresini dinler. Host ve Origin başlıkları ile oturuma özel belirteci denetler. CORS kapalıdır. QR eşleştirmesinin geçici özel ağ bağlantısı ayrıdır. Sunucu projelere erişebilir ve yerel Codex yetkileriyle işlem yapabilir. Sadece güvenilir bir bilgisayarda kullanın, bağlantı noktasını proxy veya tünel üzerinden dışarıya açmayın. Sohbetlerde uzak resimler engellenir. Masaüstü istemcisi yeni pencereleri ve dış sayfalara geçişi önler.

### Geliştirme ve test

Deponun `studio` dizininde Node.js 22.12 veya üzerini ve npm’i kullanın.

```sh
npm ci
npm run build
npm test
node test/cli.mjs
npm start
```

CLI testi geçici bir yerel model hizmeti ve ayrı Codex ayar dizini kullanır. Ücretli bir modele gerek yoktur. Arayüz testi boş Codex ayarlarıyla yalıtılmış, başsız Chromium’da çalışır. `CHROME_BIN` değişkenini Chromium yoluna ayarlayıp `node test/ui.mjs` çalıştırın. Kaydırıcı, model seçenekleri ve gönderilen parametreler için aynı ayarlarla `node test/picker.mjs` kullanın. Paketlenmiş uygulama için `STUDIO_EXE` değişkenini uygulama yoluna ayarlayıp `node test/desktop.mjs` çalıştırın. Ekran görüntülerinin klasörünü `SHOTS` belirler.

### Paket ve Windows yükleyicisi oluşturma

Hedef sistemde `npm run pack` çalıştırın. Çıktılar `out/<version>/` altındadır. Windows x64’te ardından Python 3.11 veya üzeriyle `python setup.py` çalıştırın. NSIS 3, PATH içinde olmalı veya `MAKENSIS` ile çalıştırılabilir dosyanın yolu belirtilmelidir. Yükleyici geçerli kullanıcının Programs dizininde sürüme özel bir klasör kullanır.

### Eşleştirme testleri

`studio` dizininde `npm test` kullanın. `npm run build` sonrasında `CHROME_BIN` ile Chromium yolunu, `STUDIO_ANDROID` ile Android kaynak kodunun kökünü belirtin. İki arayüzü yerel TLS ve test hizmetiyle sınamak için `node test/link-ui.mjs` çalıştırın. `STUDIO_EXE` değişkenini paketlenmiş uygulamaya ayarlayıp Electron süreçleri arası iletişimi, QR görüntüsünü ve sanal kamerayı `node test/link-ui.mjs --desktop` ile kontrol edin. Ayrı bir test bilgisayarı veya profili kullanın.

### Katkıda bulunma ve çeviri

Birleştirme isteği açmadan önce [katkı kılavuzuna](../docs/contributing.md) bakın.

Bu README dosyasına yeni bir dil eklemek için sayfanın başına bir bağlantı ve çeviri için ayrı bir `<details>` bölümü ekleyin. Bölümün hemen önüne benzersiz bir bağlantı hedefi yerleştirin. `lang` ve `dir` değerlerini dile göre ayarlayın, komut ve bağlantıları güncel tutun ve `#english` hedefine bir dönüş bağlantısı ekleyin.

Depodaki [lisans](../LICENSE) ve [NOTICE](../NOTICE) geçerlidir. Vite üretim derlemesinde üçüncü taraf bildirimlerini `dist` altında oluşturur.

[↑ İngilizce metne dön](#english)

</div>

</details>

<a name="de"></a>

<details>
<summary><strong>Deutsch · Deutsche Anleitung öffnen</strong></summary>

<div dir="ltr" lang="de">

## Codex Studio für Desktop und lokales Web

Studio ist ein unabhängiger Community-Client für den quelloffenen Codex-App-Server. OpenAI veröffentlicht das [ursprüngliche CLI](https://github.com/openai/codex) separat.

[Desktop- und Webversionen](https://github.com/mohamadkheiry/codex/releases) · [Android-Versionen](https://github.com/mohamadkheiry/codex-android/releases) · [Projektübersicht](../README.md#de)

**[Windows-Installer (x64)](https://github.com/mohamadkheiry/codex/releases/download/studio-v0.3.1/Codex-Studio-0.3.1-Setup-x64.exe)** · [Linux x64](https://github.com/mohamadkheiry/codex/releases/download/studio-v0.3.1/Codex-Studio-Linux-0.3.1-x64.zip) · [Lokale Webversion](https://github.com/mohamadkheiry/codex/releases/download/studio-v0.3.1/Codex-Studio-Web-0.3.1.zip) · [Android-APK (ARM64)](https://github.com/mohamadkheiry/codex-android/releases/download/v0.7.0/Codex-Studio-0.7.0-arm64.apk)

Versionshinweise · [Studio 0.3.1](https://github.com/mohamadkheiry/codex/releases/tag/studio-v0.3.1) · [Android 0.7.0](https://github.com/mohamadkheiry/codex-android/releases/tag/v0.7.0)

### Erste Schritte

Installiere [Codex CLI](https://github.com/openai/codex) und melde dich bei Bedarf mit `codex login` an. Studio verwendet die vorhandenen lokalen Einstellungen und die CLI-Anmeldung. Über `CODEX_BIN` kannst du den absoluten Pfad zu einer vertrauenswürdigen ausführbaren Datei angeben, auch zu einer aus diesem Fork erstellten Version. Das Paket enthält keine Modellgewichte.

- **Windows x64** — Starte `Codex-Studio-0.3.1-Setup-x64.exe` für das aktuelle Benutzerkonto oder entpacke die portable Version und öffne `Codex Studio.exe`. Die Windows-Pakete sind unsigniert.
- **Linux x64** — Entpacke das Archiv unter Beibehaltung der Unix-Dateirechte und starte im entpackten Verzeichnis `./codex-studio`. Die grafische Sitzung muss die Electron-Sandbox unterstützen.
- **Lokale Webversion** — Führe im entpackten Web-Desktop-Verzeichnis mit Node.js ab 22.12 den Befehl `node server.mjs "/absolute/path/to/your/project"` aus. Unter Windows geht zum Beispiel `node server.mjs "D:\Projects\demo"`. Öffne die [lokale Web-App](http://127.0.0.1:4317). Mit Strg+C beendest du den Server. Für die fertige Web-App ist keine npm-Installation nötig.
- **macOS und weitere Electron-Plattformen** — Führe im entpackten Web-Desktop-Verzeichnis `npm ci` und anschließend `npm run desktop` aus. Bei einem Checkout aus dem Repository führe vor dem Start auch `npm run build` aus. Mit `npm run pack` erstellst du ein Paket für Betriebssystem und Prozessor des Zielrechners. Signierung und Beglaubigung sind separate Schritte.

Die Desktop-App öffnet das letzte Projekt oder einen eigenen Ordner für Codex Studio unter „Dokumente“. Über **Open** wählst du einen anderen Ordner. Mit `STUDIO_ROOT` kannst du das Startverzeichnis vorgeben. Beim Start im Ordner `studio` des Repositorys nimmt der Webserver standardmäßig dessen übergeordnetes Verzeichnis. Gib am besten einen konkreten Projektpfad an.

### Sprache ändern

Öffne auf dem Desktop oder im Browser **Einstellungen → Sprache**. Unter Android kannst du die Sprache vor der Anmeldung oder im Kontomenü ändern. Zur Auswahl stehen Englisch, Persisch, Arabisch, Türkisch, Deutsch und Französisch. Die Sprache dieser Anleitung wählst du über die Links oben auf der Seite.

### [Einen Chat mit einem zweiten Gerät verbinden](LINK-DEVICES.md)

**Studio 0.5.0 + Android 0.6.0** · Für Internet müssen beide Apps mit [demselben Relay](relay/) gebaut sein. Die älteren Downloads oben unterstützen nur lokale Verbindungen.

1. Wähle für verschiedene Netze auf dem Host **Internet**. Für eine direkte Verbindung nutze dasselbe private WLAN und **Lokales Netzwerk**. Lass Studio geöffnet und verhindere, dass das Hostgerät in den Ruhezustand wechselt. Der Host benötigt eine funktionierende Codex-Anmeldung oder einen eingerichteten Modellanbieter. Der Gast braucht kein Konto.
2. Öffne auf dem Host einen Chat. Wähle auf dem Desktop **Link devices** oder tippe unter Android auf das QR-Symbol. Prüfe den Chatnamen und den Netzwerkadapter und wähle **Log in on another device**.
3. Wähle auf dem Gastgerät **Link another device** oder das QR-Symbol und dann **Scan QR code** oder **Open QR image**. Vergleiche die sechs Ziffern auf beiden Geräten. Bestätige auf dem Host mit **Codes match · Allow** nur dann, wenn du das Gerät kennst und die Codes übereinstimmen.
4. Der Gast sieht Ausschnitte aus bis zu zwölf der letzten Nachrichten und anschließend neue Nachrichten dieses Chats. Prüfe vorher, ob darin private Texte oder Dateiinhalte vorkommen. Der Host bestätigt oder verwirft jede vorgeschlagene Anfrage. Modell, Projekt, Rechte und Abrechnung richten sich nach dem Host.
5. Wähle auf dem Host **Disconnect device** oder schließe den Chat auf dem Gastgerät. Ein Wechsel des Chats oder Projekts beendet die Verbindung. Kopple die Geräte nach einem Verbindungsabbruch erneut.

Der lokale QR-Code enthält Adresse und Port, der Internet-Code eine zufällige Raumkennung. Beide enthalten eine einmalige Einladung und den Fingerabdruck eines temporären Zertifikats. Der Gast prüft das TLS-Zertifikat anhand dieses Fingerabdrucks. Die Einladung gilt zwei Minuten, die bestätigte Verbindung höchstens 30 Minuten. Veröffentliche den Code nicht und leite ihn nicht weiter. Anmeldedaten bleiben auf dem Host. Der Gast erhält keinen direkten Dateizugriff.

Nur die Desktop- und Android-Apps von Studio können sich so verbinden. Die Webversion und die offiziellen Codex-Apps unterstützen diese Funktion nicht. Prüfe bei Problemen die WLAN-Client-Isolation, den Netzwerkadapter, das VPN und die Firewall. Verwende keine öffentlichen Netze oder Portweiterleitungen.

### Mit Studio arbeiten

Wähle ein vertrauenswürdiges Projekt, das Modell und die gewünschte Denktiefe. Die Eingabetaste sendet die Nachricht, Umschalt+Eingabe fügt einen Zeilenumbruch ein. Der Verlauf gehört zum ausgewählten Ordner. Hefte häufig genutzte Chats an oder durchsuche mit Strg+K die geladenen Titel. Strg+B blendet die Seitenleiste ein oder aus. Über **+** kannst du pro Anfrage bis zu sechs UTF-8-Textdateien mit je maximal 150 KB anhängen. Beim Senden gehen Eingabe und Anhänge an deinen Modellanbieter.

Jede Sitzung startet im Lesemodus **Read only**. Wähle **Workspace write**, um Änderungen zu erlauben. Anfragen für Befehle und Dateiänderungen erscheinen einzeln. Studio lehnt nicht unterstützte Anfragen ab. Die Prüfung zeigt den Git-Status, Änderungen an versionierten Dateien gegenüber HEAD und die Namen neuer, noch nicht erfasster Dateien ohne Inhalt. Beginne mit einer sauberen Arbeitskopie und prüfe das Ergebnis. In den Einstellungen wählst du ein helles oder dunkles Design oder übernimmst die Systemvorgabe. Studio erkennt die Schreibrichtung persischer Texte automatisch.

### Modell, Denktiefe und Geschwindigkeit

Öffne die Modellauswahl neben der Schaltfläche zum Senden. Stelle die Denktiefe mit dem Schieberegler oder den Pfeiltasten ein. Bei Modellen mit Low, Medium, High, Extra High und Max entspricht die vierte Stufe Extra High. Klicke auf den Modellnamen, um das Modell zu wechseln oder, falls verfügbar, Ultra oder Persistent auszuwählen.

Das Blitzsymbol schaltet für künftige Anfragen zwischen Standard und Fast um. Fast kann mehr Kontingent verbrauchen. Der Rücksetzpfeil stellt die CLI-Vorgaben für das aktuelle Projekt wieder her. Studio speichert deine Auswahl separat und lässt die CLI-Konfigurationsdatei unverändert.

### Datenschutz und Einschränkungen

Desktop und Web basieren auf demselben Code. Pro Chat kann eine Anfrage gleichzeitig laufen. Studio unterstützt fortlaufende Antworten, Abbruch, Projektwechsel, Berechtigungen, Verlauf, Dateianhänge und Git-Prüfung. Cloud-Aufgaben, Audio, Browsersteuerung, Plugin-Verwaltung und geplante Aufgaben gehören nicht zum Funktionsumfang. Die Korrekturen für die Python- und TypeScript-SDKs liegen in eigenen Commits. Studio nutzt die Standardein- und -ausgabe des installierten CLI.

Der HTTP-Server lauscht nur auf der lokalen IPv4-Loopback-Adresse. Er prüft Host, Origin und ein instanzspezifisches Token. CORS bleibt deaktiviert. Die temporäre private Netzwerkverbindung für QR-Codes ist davon getrennt. Der Server kann mit deinen lokalen Codex-Rechten auf Projekte zugreifen und Aktionen ausführen. Verwende ihn nur auf einem vertrauenswürdigen Rechner und gib den Port niemals über einen Proxy oder Tunnel frei. Bilder von externen Servern werden im Chat ausgeblendet. Die Desktop-App blockiert neue Fenster und externe Navigation.

### Entwicklung und Tests

Verwende im Verzeichnis `studio` des Repositorys Node.js ab 22.12 und npm.

```sh
npm ci
npm run build
npm test
node test/cli.mjs
npm start
```

Der CLI-Integrationstest verwendet einen temporären lokalen Modell-Endpunkt und ein eigenes Codex-Verzeichnis. Kostenpflichtige Modellanfragen sind nicht erforderlich. Der Oberflächentest nutzt eine isolierte Chromium-Instanz ohne Fenster und ein leeres Codex-Verzeichnis. Setze `CHROME_BIN` auf die Chromium-Datei und starte `node test/ui.mjs`. Mit `node test/picker.mjs` prüfst du Regler, Modelloptionen und übertragene Parameter. Für die paketierte Anwendung setze `STUDIO_EXE` auf die ausführbare Datei und starte `node test/desktop.mjs`. `SHOTS` bestimmt den Ordner für Bildschirmfotos.

### Paket oder Windows-Installer erstellen

Führe auf dem Zielsystem `npm run pack` aus. Die Pakete liegen unter `out/<version>/`. Unter Windows x64 startest du danach `python setup.py` mit Python ab 3.11 und NSIS 3 im PATH. Alternativ gibst du den Pfad zur NSIS-Datei über `MAKENSIS` an. Das Installationsprogramm verwendet im Programs-Verzeichnis des aktuellen Kontos einen Unterordner für die jeweilige Version.

### Geräteverbindung testen

Führe in `studio` den Befehl `npm test` aus. Setze nach `npm run build` die Variable `CHROME_BIN` auf Chromium und `STUDIO_ANDROID` auf das Stammverzeichnis des Android-Quellcodes. Mit `node test/link-ui.mjs` prüfst du beide Oberflächen mit einem Testdienst und lokalem TLS. Setze `STUDIO_EXE` auf die paketierte Anwendung und prüfe mit `node test/link-ui.mjs --desktop` die Kommunikation zwischen Electron-Prozessen, die QR-Anzeige und die virtuelle Kamera. Verwende einen eigenen Testrechner oder ein Testprofil.

### Mitwirken und übersetzen

Lies vor einem Pull Request den [Leitfaden für Beiträge](../docs/contributing.md).

Für eine weitere Sprache in dieser README ergänze oben einen Link und weiter unten einen `<details>`-Abschnitt mit einem eindeutigen Sprungziel direkt davor. Setze `lang` und `dir` passend zur Sprache, halte Befehle und Links aktuell und füge einen Rückverweis auf `#english` ein.

Es gelten die [Lizenz](../LICENSE) und [NOTICE](../NOTICE) des Repositorys. Beim Produktions-Build legt Vite die Hinweise zu Drittanbietern unter `dist` ab.

[↑ Zurück zur englischen Fassung](#english)

</div>

</details>

<a name="fr"></a>

<details>
<summary><strong>Français · Ouvrir le guide en français</strong></summary>

<div dir="ltr" lang="fr">

## Codex Studio pour ordinateur et Web local

Studio est un client communautaire indépendant pour le serveur d’application libre de Codex. OpenAI publie séparément [l’outil en ligne de commande d’origine](https://github.com/openai/codex).

[Versions pour ordinateur et Web](https://github.com/mohamadkheiry/codex/releases) · [Versions Android](https://github.com/mohamadkheiry/codex-android/releases) · [Présentation du projet](../README.md#fr)

**[Programme d’installation Windows (x64)](https://github.com/mohamadkheiry/codex/releases/download/studio-v0.3.1/Codex-Studio-0.3.1-Setup-x64.exe)** · [Linux x64](https://github.com/mohamadkheiry/codex/releases/download/studio-v0.3.1/Codex-Studio-Linux-0.3.1-x64.zip) · [Web local](https://github.com/mohamadkheiry/codex/releases/download/studio-v0.3.1/Codex-Studio-Web-0.3.1.zip) · [APK Android (ARM64)](https://github.com/mohamadkheiry/codex-android/releases/download/v0.7.0/Codex-Studio-0.7.0-arm64.apk)

Notes de version · [Studio 0.3.1](https://github.com/mohamadkheiry/codex/releases/tag/studio-v0.3.1) · [Android 0.7.0](https://github.com/mohamadkheiry/codex-android/releases/tag/v0.7.0)

### Premiers pas

Installez [Codex CLI](https://github.com/openai/codex) et, si nécessaire, connectez-vous avec `codex login`. Studio reprend la configuration locale et l’authentification de la CLI. Vous pouvez définir `CODEX_BIN` avec le chemin absolu d’un exécutable de confiance, y compris celui compilé depuis ce dépôt. Les poids des modèles ne sont pas inclus.

- **Windows x64** — Exécutez `Codex-Studio-0.3.1-Setup-x64.exe` pour le compte actuel ou décompressez la version portable et ouvrez `Codex Studio.exe`. Les versions Windows ne sont pas signées.
- **Linux x64** — Extrayez l’archive en préservant les droits Unix, puis lancez `./codex-studio` depuis le dossier obtenu. Utilisez une session graphique qui prend en charge le bac à sable d’Electron.
- **Web local** — Dans le dossier Web-Desktop décompressé, exécutez `node server.mjs "/absolute/path/to/your/project"` avec Node.js 22.12 ou ultérieur. Sous Windows, utilisez par exemple `node server.mjs "D:\Projects\demo"`. Ouvrez [l’application locale](http://127.0.0.1:4317). Arrêtez le serveur avec Ctrl+C. La version Web déjà compilée ne nécessite aucune installation via npm.
- **macOS et autres plateformes prises en charge par Electron** — Dans le dossier Web-Desktop décompressé, exécutez `npm ci`, puis `npm run desktop`. Si vous travaillez depuis les sources, exécutez aussi `npm run build` avant de démarrer. Sur la machine cible, `npm run pack` crée un paquet adapté au système et au processeur. La signature et la notarisation sont des étapes distinctes.

Sur ordinateur, Studio ouvre le dernier projet ou un dossier dédié dans Documents. Choisissez **Open** pour changer de dossier. Vous pouvez définir le répertoire initial avec `STUDIO_ROOT`. Au lancement depuis le dossier `studio` du dépôt, le serveur Web prend par défaut le répertoire parent. Il est préférable de préciser le chemin du projet.

### Changer de langue

Sur ordinateur ou dans le navigateur, ouvrez **Paramètres → Langue**. Sur Android, choisissez la langue avant de vous connecter ou dans le menu du compte. Les langues disponibles sont l’anglais, le persan, l’arabe, le turc, l’allemand et le français. Les liens en haut de ce fichier permettent de changer la langue du guide.

### [Associer une conversation à un second appareil](LINK-DEVICES.md)

**Studio 0.5.0 + Android 0.6.0** · Pour Internet, les deux applications doivent être compilées avec [le même relais](relay/). Les anciens téléchargements ci-dessus prennent uniquement en charge le réseau local.

1. Sur des réseaux différents, sélectionnez **Internet** sur l’hôte. Pour une liaison directe, choisissez **Réseau local** et connectez les appareils au même Wi-Fi privé. Gardez Studio ouvert et l’appareil hôte en éveil. L’hôte doit disposer d’une session Codex valide ou d’un fournisseur de modèle configuré. L’invité peut participer sans compte.
2. Ouvrez la conversation sur l’hôte. Choisissez **Link devices** sur ordinateur ou l’icône QR sur Android. Vérifiez le nom de la conversation et l’interface réseau, puis choisissez **Log in on another device**.
3. Sur l’appareil invité, sélectionnez **Link another device** ou l’icône QR, puis **Scan QR code** ou **Open QR image**. Comparez les six chiffres des deux écrans. Ne validez **Codes match · Allow** sur l’hôte que si vous reconnaissez l’appareil et que les codes correspondent.
4. L’invité voit des extraits des douze derniers messages au maximum, puis les nouveaux messages de cette conversation. Vérifiez les textes et le contenu des fichiers avant le partage. L’hôte accepte ou refuse chaque demande proposée. Le modèle, le projet, les autorisations et la facturation de l’hôte s’appliquent.
5. Sur l’hôte, choisissez **Disconnect device**, ou fermez la conversation sur l’appareil invité. Changer de conversation ou de projet coupe la liaison. Recommencez l’association en cas de déconnexion.

Le QR code local indique une adresse et un port. Le code Internet utilise un identifiant aléatoire. Tous deux contiennent une invitation unique et l’empreinte d’un certificat temporaire. L’invité vérifie le certificat TLS à l’aide de cette empreinte. L’invitation expire au bout de deux minutes et la liaison confirmée dure jusqu’à 30 minutes. Ne publiez ni ne transférez le code. Les identifiants restent sur l’hôte et l’invité n’accède pas directement aux fichiers.

Seules les applications Studio pour ordinateur et Android prennent en charge cette liaison. La version Web et les applications officielles de Codex ne peuvent pas la rejoindre. En cas d’échec, vérifiez l’isolation des clients Wi-Fi, l’interface réseau, le VPN et le pare-feu. Évitez les réseaux publics et la redirection de ports.

### Travailler avec Studio

Choisissez un projet de confiance, le modèle et le niveau de raisonnement. Entrée envoie votre message et Maj+Entrée insère un saut de ligne. L’historique correspond au dossier sélectionné. Épinglez vos conversations fréquentes ou recherchez parmi les titres chargés avec Ctrl+K. Ctrl+B affiche ou masque la barre latérale. Avec **+**, joignez jusqu’à six fichiers texte UTF-8 de 150 Ko chacun par envoi. Le message et les pièces jointes sont transmis au fournisseur de modèle configuré lors de l’envoi.

Les sessions s’ouvrent en lecture seule (**Read only**). Sélectionnez **Workspace write** pour autoriser les modifications. Les demandes d’exécution et de modification sont présentées une par une. Studio refuse les demandes incompatibles. Le panneau de révision affiche l’état Git, les écarts des fichiers suivis par rapport à HEAD et les noms des fichiers non suivis, sans leur contenu. Partez d’une copie de travail propre et vérifiez les changements. Les paramètres proposent les thèmes clair, sombre ou système. Le sens d’écriture du persan est détecté automatiquement.

### Modèle, raisonnement et vitesse

Ouvrez le sélecteur de modèle près du bouton d’envoi. Faites glisser le curseur ou utilisez les flèches du clavier pour régler l’effort de raisonnement. Pour les modèles proposant Low, Medium, High, Extra High et Max, la quatrième position correspond à Extra High. Cliquez sur le nom pour changer de modèle ou sélectionner Ultra ou Persistent si ces modes sont disponibles.

L’éclair bascule entre la vitesse standard et Fast pour les demandes suivantes. Le mode Fast peut consommer davantage de quota. La flèche de réinitialisation rétablit les réglages par défaut de la CLI pour le projet actuel. Studio enregistre vos choix séparément et laisse le fichier de configuration de la CLI intact.

### Confidentialité et limites

Les clients Web et pour ordinateur partagent le même code. Une seule requête peut être active par conversation. Studio permet de lire la réponse au fil de sa génération, de l’interrompre, de changer de projet, de gérer les autorisations, l’historique et les pièces jointes, et de vérifier les changements Git. Les tâches hébergées, l’audio, le pilotage du navigateur, la gestion des extensions et les tâches planifiées ne sont pas pris en charge. Les corrections des SDK Python et TypeScript figurent dans des commits distincts. Studio communique avec la CLI installée par les flux standard d’entrée et de sortie.

Le serveur HTTP écoute uniquement sur l’adresse de bouclage IPv4. Il vérifie Host, Origin et un jeton propre à l’instance. CORS reste désactivé. L’association par QR code ouvre une liaison temporaire distincte sur le réseau privé. Le serveur peut accéder aux projets et agir avec les droits de votre installation Codex. Utilisez-le uniquement sur une machine de confiance. N’exposez jamais le port par un proxy ou un tunnel. Les images distantes sont bloquées dans les conversations. Sur ordinateur, Studio bloque les nouvelles fenêtres et la navigation externe.

### Développement et tests

Dans le répertoire `studio` du dépôt, utilisez Node.js 22.12 ou ultérieur et npm.

```sh
npm ci
npm run build
npm test
node test/cli.mjs
npm start
```

Le test d’intégration de la CLI utilise un service de modèle local et un répertoire Codex temporaires. Il ne nécessite aucune requête payante. Le test d’interface utilise une instance isolée de Chromium sans fenêtre et un répertoire Codex vide. Indiquez le chemin de Chromium dans `CHROME_BIN` et lancez `node test/ui.mjs`. Avec ces mêmes réglages, `node test/picker.mjs` vérifie le curseur, les modèles et les paramètres transmis. Indiquez l’exécutable de l’application empaquetée dans `STUDIO_EXE` et lancez `node test/desktop.mjs`. `SHOTS` définit le dossier des captures d’écran.

### Créer un paquet ou un programme d’installation Windows

Exécutez `npm run pack` sur la plateforme cible. Les paquets sont écrits dans `out/<version>/`. Sous Windows x64, lancez ensuite `python setup.py` avec Python 3.11 ou ultérieur et NSIS 3 dans le PATH. Vous pouvez aussi définir `MAKENSIS` avec le chemin de l’exécutable NSIS. Le programme s’installe dans un sous-dossier propre à la version sous Programs pour le compte actuel.

### Tester l’association

Lancez `npm test` dans `studio`. Après `npm run build`, indiquez le chemin de Chromium dans `CHROME_BIN` et la racine des sources Android dans `STUDIO_ANDROID`. Exécutez `node test/link-ui.mjs` pour tester les deux interfaces avec un fournisseur de test et une liaison TLS locale. Définissez `STUDIO_EXE` avec le chemin de l’application empaquetée, puis utilisez `node test/link-ui.mjs --desktop` pour vérifier les échanges entre processus Electron, l’affichage du QR code et la caméra virtuelle. Utilisez une machine ou un profil de test distinct.

### Contribuer et traduire

Consultez le [guide de contribution](../docs/contributing.md) avant de proposer une demande de fusion.

Pour ajouter une langue à ce README, insérez un lien en haut du fichier et une nouvelle section `<details>` précédée d’une ancre unique. Adaptez `lang` et `dir` à la langue, tenez les commandes et les liens à jour et ajoutez un lien de retour vers `#english`.

La [licence](../LICENSE) et le fichier [NOTICE](../NOTICE) du dépôt s’appliquent. Lors de la compilation de production, Vite place les mentions relatives aux tiers dans `dist`.

[↑ Retour à la version anglaise](#english)

</div>

</details>
