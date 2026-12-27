<a name="english"></a>

# Codex Studio (community fork)

[English](#english) | [فارسی](#fa) | [العربية](#ar) | [Türkçe](#tr) | [Deutsch](#de) | [Français](#fr)

This fork adds an independent [local web and desktop client](studio/README.md) for Codex, plus cancellation fixes and regression tests in the [Python SDK](sdk/python) and [TypeScript SDK](sdk/typescript). The upstream CLI and the Studio client are separate programs.

[Desktop and web releases](https://github.com/mohamadkheiry/codex/releases) · [Android project](https://github.com/mohamadkheiry/codex-android) · [Android releases](https://github.com/mohamadkheiry/codex-android/releases)

**[Windows installer (x64)](https://github.com/mohamadkheiry/codex/releases/download/studio-v0.3.1/Codex-Studio-0.3.1-Setup-x64.exe)** · [Linux x64](https://github.com/mohamadkheiry/codex/releases/download/studio-v0.3.1/Codex-Studio-Linux-0.3.1-x64.zip) · [Local web](https://github.com/mohamadkheiry/codex/releases/download/studio-v0.3.1/Codex-Studio-Web-0.3.1.zip) · [Android APK (ARM64)](https://github.com/mohamadkheiry/codex-android/releases/download/v0.7.0/Codex-Studio-0.7.0-arm64.apk)

Release notes · [Studio 0.3.1](https://github.com/mohamadkheiry/codex/releases/tag/studio-v0.3.1) · [Android 0.7.0](https://github.com/mohamadkheiry/codex-android/releases/tag/v0.7.0)

**Pull requests are welcome.** [Read the contribution guide](docs/contributing.md) or [compare your branch](https://github.com/mohamadkheiry/codex/compare/main...main?expand=1). Choose **compare across forks** and set the base to `mohamadkheiry/codex` on `main`.

![Studio in light mode, with a local project and a new chat](studio/screenshot.png)

To try Studio with Node.js 22.12+ and a signed-in Codex CLI, run these commands from the repository root.

```sh
cd studio
npm ci
npm run build
npm start
```

Open [Studio on this computer](http://127.0.0.1:4317) or use `npm run desktop` for the Electron app. See [the setup and testing guide](studio/README.md) for platform support, permissions and known limits.

### Projects, language and privacy

Open a trusted folder. Studio starts in **Read only** mode. Select **Workspace write** to allow edits, review approval requests and check changes in Git. Prompts, attachments and context read from the project can reach your configured provider. Keep secrets out of the project and keep the local web server on this computer.

Open **Settings → Language** to choose English, Persian, Arabic, Turkish, German or French in desktop or web Studio. On Android, choose the language before signing in or from the account menu.

The desktop and Android apps can [share one chat by QR](studio/LINK-DEVICES.md) on a trusted private network. The guest sees recent excerpts and new messages. The host approves each proposed prompt and keeps the sign-in credentials. Pairing is unavailable in the browser client. See the [Android guide](https://github.com/mohamadkheiry/codex-android#english) for phone setup, folder access and command limits.

**Studio 0.5.0 + Android 0.6.0** · Internet mode requires both apps to be built with the [same relay](studio/relay/). The older downloads above support local pairing only. For separate networks, choose **Internet** on the host. For a direct connection, use the same private Wi-Fi and choose **Local network**.

### Test or translate Studio

From `studio/`, run `npm test` and `node test/cli.mjs` after the build. The CLI test uses a local model fixture. The [Studio guide](studio/README.md) covers browser and desktop UI tests, packaging and limitations.

To translate this README, add a link at the top and a new `<details>` section with a unique anchor before it. Set `lang` and `dir` for the translation, keep the commands and links in sync, and include a link back to `#english`.

## Upstream Codex CLI

<p align="center"><strong>Codex CLI</strong> is a coding agent from OpenAI that runs locally on your computer.</p>
<p align="center">
  <img src="https://github.com/openai/codex/blob/main/.github/codex-cli-splash.png" alt="Codex CLI splash" width="80%" />
</p>
<p>If you want Codex in your code editor (VS Code, Cursor, Windsurf), <a href="https://developers.openai.com/codex/ide">install in your IDE.</a>
<br>If you want the desktop app experience, run <code>codex app</code> or visit <a href="https://chatgpt.com/codex?app-landing-page=true">the Codex App page</a>.
<br>If you are looking for the <em>cloud-based agent</em> from OpenAI, <strong>Codex Web</strong>, go to <a href="https://chatgpt.com/codex">chatgpt.com/codex</a>.</p>

---

## Quickstart

### Installing and running Codex CLI

Install Codex CLI on macOS or Linux with the standalone installer.

```shell
curl -fsSL https://chatgpt.com/codex/install.sh | sh
```

Use this command on Windows.

```shell
powershell -ExecutionPolicy ByPass -c "irm https://chatgpt.com/codex/install.ps1 | iex"
```

The standalone installers download from `https://releases.openai.com/codex` by default and fall back to GitHub Releases if a metadata or asset download is unavailable. To force GitHub Releases, set `CODEX_INSTALLER_USE_RELEASES_OPENAI_COM` to `false` (`0` and `no` are also accepted).

```shell
curl -fsSL https://chatgpt.com/codex/install.sh | CODEX_INSTALLER_USE_RELEASES_OPENAI_COM=false sh
```

```powershell
$env:CODEX_INSTALLER_USE_RELEASES_OPENAI_COM='false'; irm https://chatgpt.com/codex/install.ps1 | iex
```

You can also install Codex CLI with npm or Homebrew.

```shell
# Install using npm
npm install -g @openai/codex
```

```shell
# Install using Homebrew
brew install --cask codex
```

Then simply run `codex` to get started.

<details>
<summary>You can also go to the <a href="https://github.com/openai/codex/releases/latest">latest GitHub Release</a> and download the appropriate binary for your platform.</summary>

Choose the archive for your operating system and CPU.

- macOS
  - Apple Silicon/arm64 — `codex-aarch64-apple-darwin.tar.gz`
  - x86_64 (older Mac hardware) — `codex-x86_64-apple-darwin.tar.gz`
- Linux
  - x86_64 — `codex-x86_64-unknown-linux-musl.tar.gz`
  - arm64 — `codex-aarch64-unknown-linux-musl.tar.gz`

Each archive contains a single entry with the platform baked into the name (e.g., `codex-x86_64-unknown-linux-musl`), so you likely want to rename it to `codex` after extracting it.

</details>

### Using Codex with your ChatGPT plan

Run `codex` and select **Sign in with ChatGPT**. We recommend signing into your ChatGPT account to use Codex as part of your Plus, Pro, Business, Edu, or Enterprise plan. [Learn more about what's included in your ChatGPT plan](https://help.openai.com/en/articles/11369540-codex-in-chatgpt).

You can also use Codex with an API key, but this requires [additional setup](https://developers.openai.com/codex/auth#sign-in-with-an-api-key).

## Docs

- [**Codex Documentation**](https://developers.openai.com/codex)
- [**Contributing**](./docs/contributing.md)
- [**Installing & building**](./docs/install.md)
- [**Open source fund**](./docs/open-source-fund.md)

This repository is licensed under the [Apache-2.0 License](LICENSE).

---

<a name="fa"></a>

<details>
<summary><strong>فارسی · برای خواندن راهنما این بخش را باز کنید</strong></summary>

<div dir="rtl" lang="fa">

## کدکس استودیو، نسخهٔ مستقل جامعهٔ کاربری

در این شاخه، [برنامهٔ دسکتاپ و وب محلی](studio/README.md#fa) به پروژهٔ کدکس اضافه شده است. رفع اشکالات لغو درخواست و آزمون‌های جلوگیری از تکرار آن‌ها را هم در کتابخانه‌های [پایتون](sdk/python) و [تایپ‌اسکریپت](sdk/typescript) می‌یابید. استودیو و ابزار خط فرمان رسمی کدکس دو برنامهٔ جداگانه هستند.

[نسخه‌های دسکتاپ و وب](https://github.com/mohamadkheiry/codex/releases) · [پروژهٔ اندروید](https://github.com/mohamadkheiry/codex-android#fa) · [نسخه‌های اندروید](https://github.com/mohamadkheiry/codex-android/releases)

**[نصب‌کنندهٔ ویندوز x64](https://github.com/mohamadkheiry/codex/releases/download/studio-v0.3.1/Codex-Studio-0.3.1-Setup-x64.exe)** · [لینوکس x64](https://github.com/mohamadkheiry/codex/releases/download/studio-v0.3.1/Codex-Studio-Linux-0.3.1-x64.zip) · [وب محلی](https://github.com/mohamadkheiry/codex/releases/download/studio-v0.3.1/Codex-Studio-Web-0.3.1.zip) · [فایل APK اندروید (ARM64)](https://github.com/mohamadkheiry/codex-android/releases/download/v0.7.0/Codex-Studio-0.7.0-arm64.apk)

توضیحات انتشار · [Studio 0.3.1](https://github.com/mohamadkheiry/codex/releases/tag/studio-v0.3.1) · [Android 0.7.0](https://github.com/mohamadkheiry/codex-android/releases/tag/v0.7.0)

برای مشارکت، [راهنما](docs/contributing.md) را بخوانید یا [شاخهٔ خود را مقایسه کنید](https://github.com/mohamadkheiry/codex/compare/main...main?expand=1). در گیت‌هاب **compare across forks** را انتخاب کنید. مقصد درخواست ادغام باید شاخهٔ `main` در مخزن `mohamadkheiry/codex` باشد.

![نمای روشن استودیو با یک پروژهٔ محلی و گفت‌وگوی تازه](studio/screenshot.png)

### اجرای استودیو

به Node.js نسخهٔ ۲۲٫۱۲ یا جدیدتر و ابزار خط فرمان کدکس با حساب فعال نیاز دارید. در پوشهٔ اصلی مخزن فرمان‌های زیر را اجرا کنید.

<div dir="ltr">

```sh
cd studio
npm ci
npm run build
npm start
```

</div>

[نسخهٔ محلی](http://127.0.0.1:4317) را در مرورگر باز کنید یا برای اجرای برنامهٔ دسکتاپ با Electron از `npm run desktop` استفاده کنید.

### پروژه، زبان و حریم خصوصی

پوشهٔ مطمئنی را باز کنید. استودیو در حالت فقط خواندنی (**Read only**) شروع می‌کند. برای ویرایش، **Workspace write** را انتخاب کنید. درخواست‌های دسترسی و تغییرات Git را بررسی کنید. ممکن است محتوای پیام، پیوست‌ها و اطلاعات خوانده‌شده از پروژه به سرویس مدل شما فرستاده شوند. اطلاعات محرمانه را از پروژه دور نگه دارید و وب‌سرور محلی را در دسترس دستگاه‌های دیگر نگذارید.

در دسکتاپ و وب از بخش **تنظیمات ← زبان** فارسی، انگلیسی، عربی، ترکی، آلمانی یا فرانسوی را انتخاب کنید. در اندروید این گزینه پیش از ورود یا در منوی حساب قرار دارد.

در نسخه‌های دسکتاپ و اندروید می‌توانید در یک شبکهٔ خصوصی مطمئن [یک گفت‌وگو را با QR به اشتراک بگذارید](studio/LINK-DEVICES.md). مهمان گزیده‌ای از پیام‌های اخیر و پیام‌های جدید را می‌بیند. میزبان هر درخواست را جداگانه تأیید می‌کند و اطلاعات ورود روی دستگاه او می‌ماند. نسخهٔ مرورگر از این اتصال پشتیبانی نمی‌کند. [راهنمای اندروید](https://github.com/mohamadkheiry/codex-android#fa) نصب، دسترسی به پوشه و محدودیت فرمان‌ها را توضیح می‌دهد.

**Studio 0.5.0 + Android 0.6.0** · برای اتصال اینترنتی، هر دو برنامه باید با نشانی [یک سرور واسط](studio/relay/) ساخته شوند. نسخه‌های قدیمی پیوندهای بالا فقط اتصال محلی دارند. برای اتصال از دو شبکهٔ متفاوت، روی میزبان «اینترنت» را انتخاب کنید. برای اتصال مستقیم، هر دو دستگاه را به یک وای‌فای خصوصی وصل کنید و «شبکهٔ محلی» را بزنید.

### آزمون و ترجمه

پس از ساخت برنامه، در پوشهٔ `studio/` فرمان‌های `npm test` و `node test/cli.mjs` را اجرا کنید. آزمون ابزار خط فرمان از یک سرویس محلی آزمایشی استفاده می‌کند. [راهنمای استودیو](studio/README.md#fa) آزمون رابط در مرورگر و دسکتاپ، بسته‌بندی و محدودیت‌ها را پوشش می‌دهد.

برای افزودن زبان به همین راهنما، پیوند آن را در بالای فایل بگذارید و یک بخش `<details>` با نشانهٔ پیوند یکتا پیش از آن بسازید. زبان و جهت متن را با `lang` و `dir` مشخص کنید. فرمان‌ها و پیوندها را همگام نگه دارید و پیوند بازگشت به `#english` را هم اضافه کنید.

## ابزار خط فرمان کدکس از OpenAI

Codex CLI دستیار برنامه‌نویسی OpenAI است که روی رایانهٔ خودتان اجرا می‌شود. برای VS Code،‏ Cursor و Windsurf از [راهنمای نصب در ویرایشگر](https://developers.openai.com/codex/ide) استفاده کنید. برای برنامهٔ رسمی دسکتاپ `codex app` را اجرا کنید یا به [صفحهٔ برنامهٔ کدکس](https://chatgpt.com/codex?app-landing-page=true) بروید. [کدکس وب](https://chatgpt.com/codex) دستیار ابری OpenAI است.

### نصب و اجرا

برای نصب روی مک یا لینوکس این فرمان را اجرا کنید.

<div dir="ltr">

```shell
curl -fsSL https://chatgpt.com/codex/install.sh | sh
```

</div>

برای ویندوز از این فرمان استفاده کنید.

<div dir="ltr">

```shell
powershell -ExecutionPolicy ByPass -c "irm https://chatgpt.com/codex/install.ps1 | iex"
```

</div>

نصب‌کننده‌ها ابتدا از `https://releases.openai.com/codex` دانلود می‌کنند. اگر دریافت اطلاعات یا فایل ممکن نباشد، از گیت‌هاب استفاده می‌کنند. برای دانلود مستقیم از گیت‌هاب متغیر `CODEX_INSTALLER_USE_RELEASES_OPENAI_COM` را روی `false` بگذارید. مقادیر `0` و `no` هم پذیرفته می‌شوند.

<div dir="ltr">

```shell
curl -fsSL https://chatgpt.com/codex/install.sh | CODEX_INSTALLER_USE_RELEASES_OPENAI_COM=false sh
```

</div>

<div dir="ltr">

```powershell
$env:CODEX_INSTALLER_USE_RELEASES_OPENAI_COM='false'; irm https://chatgpt.com/codex/install.ps1 | iex
```

</div>

همچنین می‌توانید یکی از فرمان‌های زیر را برای نصب از طریق npm یا Homebrew اجرا کنید.

<div dir="ltr">

```sh
npm install -g @openai/codex
```

</div>

<div dir="ltr">

```sh
brew install --cask codex
```

</div>

سپس `codex` را اجرا کنید. برای نصب دستی از [آخرین انتشار رسمی در گیت‌هاب](https://github.com/openai/codex/releases/latest)، فایل متناسب با سیستم و پردازنده‌تان را بگیرید.

| سیستم | پردازنده | فایل |
| --- | --- | --- |
| مک | Apple Silicon | `codex-aarch64-apple-darwin.tar.gz` |
| مک قدیمی | x86_64 | `codex-x86_64-apple-darwin.tar.gz` |
| لینوکس | x86_64 | `codex-x86_64-unknown-linux-musl.tar.gz` |
| لینوکس | arm64 | `codex-aarch64-unknown-linux-musl.tar.gz` |

هر بسته یک فایل اجرایی دارد که نام سیستم را در خود دارد، مانند `codex-x86_64-unknown-linux-musl`. می‌توانید پس از استخراج، نام آن را به `codex` تغییر دهید.

### ورود با حساب ChatGPT

پس از اجرای `codex`، گزینهٔ **Sign in with ChatGPT** را انتخاب کنید. برای اطلاع از امکانات طرح‌های Plus،‏ Pro،‏ Business،‏ Edu و Enterprise به [راهنمای طرح‌های ChatGPT](https://help.openai.com/en/articles/11369540-codex-in-chatgpt) مراجعه کنید. ورود با کلید API نیازمند [تنظیمات جداگانه](https://developers.openai.com/codex/auth#sign-in-with-an-api-key) است.

### مستندات و مجوز

- [مستندات کدکس](https://developers.openai.com/codex)
- [مشارکت](docs/contributing.md)
- [نصب و ساخت](docs/install.md)
- [صندوق پشتیبانی از متن‌باز](docs/open-source-fund.md)

مجوز این مخزن [Apache 2.0](LICENSE) است.

[↑ بازگشت به متن انگلیسی](#english)

</div>

</details>

<a name="ar"></a>

<details>
<summary><strong>العربية · افتح الدليل بالعربية</strong></summary>

<div dir="rtl" lang="ar">

## كدكس ستوديو، نسخة مستقلة يطوّرها المجتمع

يضيف هذا الفرع [واجهة محلية للويب وسطح المكتب](studio/README.md#ar) وإصلاحات لإلغاء الطلبات واختبارات تمنع تكرار المشكلة في حزمتي [بايثون](sdk/python) و[تايب سكريبت](sdk/typescript). يعمل Studio وأداة كدكس الأصلية لسطر الأوامر كتطبيقين منفصلين.

[إصدارات سطح المكتب والويب](https://github.com/mohamadkheiry/codex/releases) · [مشروع أندرويد](https://github.com/mohamadkheiry/codex-android#ar) · [إصدارات أندرويد](https://github.com/mohamadkheiry/codex-android/releases)

**[مثبّت ويندوز x64](https://github.com/mohamadkheiry/codex/releases/download/studio-v0.3.1/Codex-Studio-0.3.1-Setup-x64.exe)** · [لينكس x64](https://github.com/mohamadkheiry/codex/releases/download/studio-v0.3.1/Codex-Studio-Linux-0.3.1-x64.zip) · [الويب المحلي](https://github.com/mohamadkheiry/codex/releases/download/studio-v0.3.1/Codex-Studio-Web-0.3.1.zip) · [ملف APK لأندرويد (ARM64)](https://github.com/mohamadkheiry/codex-android/releases/download/v0.7.0/Codex-Studio-0.7.0-arm64.apk)

ملاحظات الإصدار · [Studio 0.3.1](https://github.com/mohamadkheiry/codex/releases/tag/studio-v0.3.1) · [Android 0.7.0](https://github.com/mohamadkheiry/codex-android/releases/tag/v0.7.0)

نرحّب بطلبات الدمج. اقرأ [دليل المساهمة](docs/contributing.md) أو [قارِن فرعك](https://github.com/mohamadkheiry/codex/compare/main...main?expand=1). اختر **compare across forks** واجعل الوجهة فرع `main` في مستودع `mohamadkheiry/codex`.

![واجهة Studio الفاتحة مع مشروع محلي ومحادثة جديدة](studio/screenshot.png)

### تشغيل Studio

استخدم Node.js بالإصدار 22.12 أو أحدث وسجّل الدخول في Codex CLI. نفّذ الأوامر التالية من المجلد الرئيسي للمستودع.

<div dir="ltr">

```sh
cd studio
npm ci
npm run build
npm start
```

</div>

افتح [التطبيق المحلي](http://127.0.0.1:4317) أو شغّل `npm run desktop` لاستخدام تطبيق Electron. اختر مجلدًا موثوقًا. يبدأ Studio بوضع القراءة فقط **Read only**. اختر **Workspace write** للسماح بالتعديلات، وراجِع طلبات الإذن والتغييرات في Git. قد يتلقى مزوّد النموذج رسائلك والمرفقات ومعلومات من المشروع. أبعد البيانات الحساسة عن المجلد ولا تعرض خادم الويب المحلي لأجهزة أخرى.

### تغيير اللغة

اختر **الإعدادات ← اللغة** في نسخة سطح المكتب أو الويب. على أندرويد، اختر اللغة قبل تسجيل الدخول أو من قائمة الحساب. اللغات المتاحة هي العربية والفارسية والإنجليزية والتركية والألمانية والفرنسية. لتغيير لغة هذا الدليل استخدم الروابط في أعلاه.

يمكن لتطبيقي سطح المكتب وأندرويد [مشاركة محادثة واحدة برمز QR](studio/LINK-DEVICES.md) على شبكة خاصة موثوقة. يرى الضيف مقتطفات حديثة والرسائل الجديدة. يوافق المضيف على كل طلب وتبقى بيانات الدخول لديه. المتصفح لا يدعم الربط. راجع [دليل أندرويد](https://github.com/mohamadkheiry/codex-android#ar) للتثبيت والوصول إلى المجلدات وحدود الأوامر.

**Studio 0.5.0 + Android 0.6.0** · يتطلب الربط عبر الإنترنت بناء التطبيقين بعنوان [الخادم الوسيط نفسه](studio/relay/). تدعم التنزيلات القديمة أعلاه الربط المحلي فقط. عند استخدام شبكتين مختلفتين اختر «الإنترنت» على الجهاز المضيف. للربط المباشر اختر «الشبكة المحلية» واتصل بالشبكة الخاصة نفسها.

### الاختبار والترجمة

بعد البناء، شغّل `npm test` و`node test/cli.mjs` من `studio/`. يستخدم اختبار سطر الأوامر مزوّدًا تجريبيًا محليًا. يشرح [دليل Studio](studio/README.md#ar) اختبارات الواجهة في المتصفح وعلى سطح المكتب وإعداد الحزم والقيود.

لإضافة لغة إلى هذا الملف، ضع رابطًا في الأعلى ثم أضف قسمًا جديدًا بعنصر `<details>` تسبقه علامة انتقال فريدة. عيّن `lang` و`dir` بما يلائم اللغة، وراجِع الأوامر والروابط عند كل تحديث وأضف رابط عودة إلى `#english`.

## أداة Codex CLI الأصلية

Codex CLI مساعد برمجة من OpenAI يعمل على حاسوبك. [ثبّته في المحرر](https://developers.openai.com/codex/ide) لاستخدامه في VS Code أو Cursor أو Windsurf. للتطبيق الرسمي شغّل `codex app` أو افتح [صفحة التطبيق](https://chatgpt.com/codex?app-landing-page=true). تجد المساعد السحابي في [Codex Web](https://chatgpt.com/codex).

### التثبيت على macOS أو لينكس

<div dir="ltr">

```shell
curl -fsSL https://chatgpt.com/codex/install.sh | sh
```

</div>

### التثبيت على ويندوز

<div dir="ltr">

```shell
powershell -ExecutionPolicy ByPass -c "irm https://chatgpt.com/codex/install.ps1 | iex"
```

</div>

تبدأ برامج التثبيت المستقلة التنزيل من `https://releases.openai.com/codex` ثم تنتقل إلى GitHub Releases عند تعذر تنزيل البيانات أو الملفات. للتنزيل مباشرة من GitHub، عيّن `CODEX_INSTALLER_USE_RELEASES_OPENAI_COM` إلى `false`. يمكن أيضًا استعمال `0` أو `no`.

<div dir="ltr">

```shell
curl -fsSL https://chatgpt.com/codex/install.sh | CODEX_INSTALLER_USE_RELEASES_OPENAI_COM=false sh
```

</div>

<div dir="ltr">

```powershell
$env:CODEX_INSTALLER_USE_RELEASES_OPENAI_COM='false'; irm https://chatgpt.com/codex/install.ps1 | iex
```

</div>

يمكنك بدلًا من ذلك التثبيت باستخدام npm أو Homebrew. اختر أحد الأمرين.

<div dir="ltr">

```shell
npm install -g @openai/codex
```

</div>

<div dir="ltr">

```shell
brew install --cask codex
```

</div>

نفّذ `codex` للبدء. للتثبيت اليدوي اختر الملف الموافق لجهازك من [آخر إصدار رسمي](https://github.com/openai/codex/releases/latest).

| النظام | المعالج | الملف |
| --- | --- | --- |
| macOS | Apple Silicon | `codex-aarch64-apple-darwin.tar.gz` |
| macOS | x86_64 | `codex-x86_64-apple-darwin.tar.gz` |
| Linux | x86_64 | `codex-x86_64-unknown-linux-musl.tar.gz` |
| Linux | arm64 | `codex-aarch64-unknown-linux-musl.tar.gz` |

يحتوي كل أرشيف على ملف تنفيذي واحد يحمل اسم المنصة، مثل `codex-x86_64-unknown-linux-musl`. يمكنك تغيير اسمه إلى `codex` بعد فك الضغط.

### تسجيل الدخول والوثائق

شغّل `codex` واختر **Sign in with ChatGPT** للاستفادة من خطط Plus أو Pro أو Business أو Edu أو Enterprise. راجع [تفاصيل الخطة](https://help.openai.com/en/articles/11369540-codex-in-chatgpt). استخدام مفتاح API يتطلب [إعدادًا إضافيًا](https://developers.openai.com/codex/auth#sign-in-with-an-api-key).

- [دليل كدكس](https://developers.openai.com/codex)
- [المساهمة](docs/contributing.md)
- [التثبيت والبناء](docs/install.md)
- [صندوق دعم المصادر المفتوحة](docs/open-source-fund.md)
- [ترخيص Apache 2.0](LICENSE)

[↑ العودة إلى النسخة الإنجليزية](#english)

</div>

</details>

<a name="tr"></a>

<details>
<summary><strong>Türkçe · Türkçe kılavuzu aç</strong></summary>

<div dir="ltr" lang="tr">

## Codex Studio topluluk sürümü

Bu çatal Codex’e [yerel web ve masaüstü istemcisi](studio/README.md#tr) ekler. [Python](sdk/python) ve [TypeScript](sdk/typescript) SDK’larında istek iptaliyle ilgili düzeltmeler ve regresyon testleri de içerir. Özgün komut satırı aracı ve Studio ayrı programlardır.

[Masaüstü ve web sürümleri](https://github.com/mohamadkheiry/codex/releases) · [Android projesi](https://github.com/mohamadkheiry/codex-android#tr) · [Android sürümleri](https://github.com/mohamadkheiry/codex-android/releases)

**[Windows yükleyicisi (x64)](https://github.com/mohamadkheiry/codex/releases/download/studio-v0.3.1/Codex-Studio-0.3.1-Setup-x64.exe)** · [Linux x64](https://github.com/mohamadkheiry/codex/releases/download/studio-v0.3.1/Codex-Studio-Linux-0.3.1-x64.zip) · [Yerel web](https://github.com/mohamadkheiry/codex/releases/download/studio-v0.3.1/Codex-Studio-Web-0.3.1.zip) · [Android APK (ARM64)](https://github.com/mohamadkheiry/codex-android/releases/download/v0.7.0/Codex-Studio-0.7.0-arm64.apk)

Sürüm notları · [Studio 0.3.1](https://github.com/mohamadkheiry/codex/releases/tag/studio-v0.3.1) · [Android 0.7.0](https://github.com/mohamadkheiry/codex-android/releases/tag/v0.7.0)

Katkılarınızı bekliyoruz. [Katkı kılavuzunu](docs/contributing.md) okuyun veya [dalınızı karşılaştırın](https://github.com/mohamadkheiry/codex/compare/main...main?expand=1). **compare across forks** seçeneğiyle hedef olarak `mohamadkheiry/codex` deposunun `main` dalını seçin.

![Açık temada yerel proje ve yeni sohbet](studio/screenshot.png)

### Studio’yu çalıştırma

Node.js 22.12 veya üzerini kullanın ve Codex CLI üzerinde oturum açın. Deponun kök dizininde şu komutları çalıştırın.

```sh
cd studio
npm ci
npm run build
npm start
```

[Yerel uygulamayı](http://127.0.0.1:4317) açın veya Electron için `npm run desktop` komutunu çalıştırın. Güvenilir bir klasör seçin. Studio **Read only** modunda açılır. Düzenlemeler için **Workspace write** seçeneğini etkinleştirin. İzin isteklerini ve Git değişikliklerini inceleyin. İletiler, ekler ve projeden okunan içerik model sağlayıcınıza gönderilebilir. Gizli bilgileri projeden uzak tutun ve yerel web sunucusunu başka cihazlara açmayın.

### Dil seçimi

Masaüstünde veya web’de **Ayarlar → Dil** yolunu izleyin. Android’de oturum açmadan önce veya hesap menüsünden dil seçebilirsiniz. İngilizce, Farsça, Arapça, Türkçe, Almanca ve Fransızca desteklenir. Bu kılavuzun dilini sayfanın başındaki bağlantılarla değiştirebilirsiniz.

Masaüstü ve Android uygulamaları güvenilir bir özel ağda [tek bir sohbeti QR ile paylaşabilir](studio/LINK-DEVICES.md). Konuk son iletilerden bölümler ve yeni iletileri görür. Ana cihazdaki kullanıcı her öneriyi onaylar. Oturum bilgileri ana cihazda kalır. Tarayıcıda eşleştirme yoktur. Telefon kurulumu, klasör erişimi ve komut sınırları için [Android kılavuzuna](https://github.com/mohamadkheiry/codex-android#tr) bakın.

**Studio 0.5.0 + Android 0.6.0** · İnternet için iki uygulama [aynı aktarma sunucusuyla](studio/relay/) derlenmelidir. Yukarıdaki eski sürümler yalnızca yerel bağlantıyı destekler. Farklı ağlarda ana cihazda **İnternet** seçeneğini kullanın. Doğrudan bağlantı için aynı özel Wi-Fi ağına bağlanıp **Yerel ağ** seçeneğini seçin.

### Test ve çeviri

Derlemeden sonra `studio/` içinde `npm test` ve `node test/cli.mjs` komutlarını çalıştırın. CLI testi yerel bir test sağlayıcısı kullanır. [Studio kılavuzu](studio/README.md#tr) tarayıcı ve masaüstü arayüz testlerini, paketlemeyi ve sınırlamaları açıklar.

Bu README dosyasına yeni bir dil eklemek için sayfanın başına bir bağlantı ve çeviri için ayrı bir `<details>` bölümü ekleyin. Bölümün hemen önüne benzersiz bir bağlantı hedefi yerleştirin. `lang` ve `dir` değerlerini dile göre ayarlayın, komut ve bağlantıları güncel tutun ve `#english` hedefine bir dönüş bağlantısı ekleyin.

## Özgün Codex CLI

OpenAI’ın geliştirdiği Codex CLI bilgisayarınızda çalışan bir kodlama aracıdır. VS Code, Cursor veya Windsurf kullanıyorsanız [düzenleyicinize kurun](https://developers.openai.com/codex/ide). Resmî masaüstü uygulaması için `codex app` komutunu çalıştırın veya [uygulama sayfasını](https://chatgpt.com/codex?app-landing-page=true) açın. Bulut hizmetine [Codex Web](https://chatgpt.com/codex) üzerinden ulaşabilirsiniz.

### macOS veya Linux’a kurulum

```shell
curl -fsSL https://chatgpt.com/codex/install.sh | sh
```

### Windows’a kurulum

```shell
powershell -ExecutionPolicy ByPass -c "irm https://chatgpt.com/codex/install.ps1 | iex"
```

Bağımsız yükleyiciler öncelikle `https://releases.openai.com/codex` adresini kullanır. Üst veriler veya dosyalar indirilemezse GitHub Releases’a geçerler. GitHub’ı doğrudan kullanmak için `CODEX_INSTALLER_USE_RELEASES_OPENAI_COM` değerini `false`, `0` veya `no` olarak ayarlayın.

```shell
curl -fsSL https://chatgpt.com/codex/install.sh | CODEX_INSTALLER_USE_RELEASES_OPENAI_COM=false sh
```

```powershell
$env:CODEX_INSTALLER_USE_RELEASES_OPENAI_COM='false'; irm https://chatgpt.com/codex/install.ps1 | iex
```

npm veya Homebrew kullanıyorsanız aşağıdaki iki komuttan birini çalıştırabilirsiniz.

```shell
npm install -g @openai/codex
```

```shell
brew install --cask codex
```

Başlamak için `codex` komutunu çalıştırın. Elle kurulum için [son resmî sürümden](https://github.com/openai/codex/releases/latest) donanımınıza uygun dosyayı seçin.

| Sistem | İşlemci | Dosya |
| --- | --- | --- |
| macOS | Apple Silicon | `codex-aarch64-apple-darwin.tar.gz` |
| macOS | x86_64 | `codex-x86_64-apple-darwin.tar.gz` |
| Linux | x86_64 | `codex-x86_64-unknown-linux-musl.tar.gz` |
| Linux | arm64 | `codex-aarch64-unknown-linux-musl.tar.gz` |

Her arşivde adında platform bilgisi bulunan tek bir çalıştırılabilir dosya vardır (örneğin `codex-x86_64-unknown-linux-musl`). Çıkardıktan sonra adını `codex` olarak değiştirebilirsiniz.

### Oturum açma ve belgeler

`codex` komutunu çalıştırıp **Sign in with ChatGPT** seçeneğini seçin. Plus, Pro, Business, Edu veya Enterprise [planınıza nelerin dâhil olduğunu inceleyin](https://help.openai.com/en/articles/11369540-codex-in-chatgpt). API anahtarı kullanmak için [ek ayar gerekir](https://developers.openai.com/codex/auth#sign-in-with-an-api-key).

- [Codex belgeleri](https://developers.openai.com/codex)
- [Katkıda bulunma](docs/contributing.md)
- [Kurulum ve derleme](docs/install.md)
- [Açık kaynak fonu](docs/open-source-fund.md)
- [Apache 2.0 lisansı](LICENSE)

[↑ İngilizce metne dön](#english)

</div>

</details>

<a name="de"></a>

<details>
<summary><strong>Deutsch · Deutsche Anleitung öffnen</strong></summary>

<div dir="ltr" lang="de">

## Codex Studio aus der Community

Dieser Fork ergänzt Codex um einen [lokalen Web- und Desktop-Client](studio/README.md#de). Die SDKs für [Python](sdk/python) und [TypeScript](sdk/typescript) enthalten außerdem Korrekturen für den Abbruch von Anfragen und passende Regressionstests. Das ursprüngliche CLI und Studio sind eigenständige Programme.

[Desktop- und Webversionen](https://github.com/mohamadkheiry/codex/releases) · [Android-Projekt](https://github.com/mohamadkheiry/codex-android#de) · [Android-Versionen](https://github.com/mohamadkheiry/codex-android/releases)

**[Windows-Installer (x64)](https://github.com/mohamadkheiry/codex/releases/download/studio-v0.3.1/Codex-Studio-0.3.1-Setup-x64.exe)** · [Linux x64](https://github.com/mohamadkheiry/codex/releases/download/studio-v0.3.1/Codex-Studio-Linux-0.3.1-x64.zip) · [Lokale Webversion](https://github.com/mohamadkheiry/codex/releases/download/studio-v0.3.1/Codex-Studio-Web-0.3.1.zip) · [Android-APK (ARM64)](https://github.com/mohamadkheiry/codex-android/releases/download/v0.7.0/Codex-Studio-0.7.0-arm64.apk)

Versionshinweise · [Studio 0.3.1](https://github.com/mohamadkheiry/codex/releases/tag/studio-v0.3.1) · [Android 0.7.0](https://github.com/mohamadkheiry/codex-android/releases/tag/v0.7.0)

Pull Requests sind willkommen. Lies den [Leitfaden](docs/contributing.md) oder [vergleiche deinen Branch](https://github.com/mohamadkheiry/codex/compare/main...main?expand=1). Wähle **compare across forks** und als Ziel den Branch `main` im Repository `mohamadkheiry/codex`.

![Studio im hellen Design mit lokalem Projekt und neuem Chat](studio/screenshot.png)

### Studio starten

Installiere Node.js ab 22.12 und melde dich im Codex CLI an. Führe die folgenden Befehle im Stammverzeichnis des Repositorys aus.

```sh
cd studio
npm ci
npm run build
npm start
```

Öffne die [lokale Web-App](http://127.0.0.1:4317) oder starte Electron mit `npm run desktop`. Wähle einen vertrauenswürdigen Ordner. Studio startet im Lesemodus **Read only**. Für Änderungen wählst du **Workspace write**. Prüfe Freigabeanfragen und Änderungen in Git. Eingaben, Anhänge und Projektinhalte können an deinen Modellanbieter übermittelt werden. Halte vertrauliche Daten aus dem Projekt heraus und mache den lokalen Webserver nicht für andere Geräte zugänglich.

### Sprache ändern

Öffne auf dem Desktop oder im Browser **Einstellungen → Sprache**. Unter Android kannst du die Sprache vor der Anmeldung oder im Kontomenü ändern. Zur Auswahl stehen Englisch, Persisch, Arabisch, Türkisch, Deutsch und Französisch. Die Sprache dieser Anleitung wählst du über die Links oben auf der Seite.

Mit der Desktop- und der Android-App kannst du in einem vertrauenswürdigen privaten Netz [einen Chat per QR-Code teilen](studio/LINK-DEVICES.md). Der Gast sieht Ausschnitte der letzten Nachrichten und neue Beiträge. Der Host prüft jede Anfrage und behält die Anmeldedaten. Die Webversion unterstützt dies nicht. Die [Android-Anleitung](https://github.com/mohamadkheiry/codex-android#de) erklärt Einrichtung, Ordnerzugriff und verfügbare Befehle.

**Studio 0.5.0 + Android 0.6.0** · Für Internet müssen beide Apps mit [demselben Relay](studio/relay/) gebaut sein. Die älteren Downloads oben unterstützen nur lokale Verbindungen. Wähle für verschiedene Netze auf dem Host **Internet**. Für eine direkte Verbindung nutze dasselbe private WLAN und **Lokales Netzwerk**.

### Studio testen und übersetzen

Führe nach dem Build in `studio/` die Befehle `npm test` und `node test/cli.mjs` aus. Der CLI-Test verwendet einen lokalen Testdienst. Der [Studio-Leitfaden](studio/README.md#de) behandelt Oberflächentests im Browser und auf dem Desktop, die Paketerstellung und Einschränkungen.

Für eine weitere Sprache in dieser README ergänze oben einen Link und weiter unten einen `<details>`-Abschnitt mit einem eindeutigen Sprungziel direkt davor. Setze `lang` und `dir` passend zur Sprache, halte Befehle und Links aktuell und füge einen Rückverweis auf `#english` ein.

## Das ursprüngliche Codex CLI

Codex CLI ist ein Programmierassistent von OpenAI und läuft lokal auf deinem Computer. Für VS Code, Cursor und Windsurf gibt es eine [Anleitung zur IDE-Installation](https://developers.openai.com/codex/ide). Starte die offizielle Desktop-App mit `codex app` oder besuche die [App-Seite](https://chatgpt.com/codex?app-landing-page=true). Den Cloud-Dienst erreichst du über [Codex Web](https://chatgpt.com/codex).

### Installation unter macOS oder Linux

```shell
curl -fsSL https://chatgpt.com/codex/install.sh | sh
```

### Installation unter Windows

```shell
powershell -ExecutionPolicy ByPass -c "irm https://chatgpt.com/codex/install.ps1 | iex"
```

Die eigenständigen Installationsprogramme laden die Dateien zunächst von `https://releases.openai.com/codex`. Sind Metadaten oder Dateien nicht verfügbar, verwenden sie GitHub Releases. Um GitHub direkt zu nutzen, setze `CODEX_INSTALLER_USE_RELEASES_OPENAI_COM` auf `false`, `0` oder `no`.

```shell
curl -fsSL https://chatgpt.com/codex/install.sh | CODEX_INSTALLER_USE_RELEASES_OPENAI_COM=false sh
```

```powershell
$env:CODEX_INSTALLER_USE_RELEASES_OPENAI_COM='false'; irm https://chatgpt.com/codex/install.ps1 | iex
```

Alternativ kannst du einen der beiden Befehle für npm oder Homebrew verwenden.

```shell
npm install -g @openai/codex
```

```shell
brew install --cask codex
```

Starte das Programm mit `codex`. Für die manuelle Installation findest du in der [aktuellen offiziellen Version](https://github.com/openai/codex/releases/latest) das passende Archiv.

| System | Prozessor | Datei |
| --- | --- | --- |
| macOS | Apple Silicon | `codex-aarch64-apple-darwin.tar.gz` |
| macOS | x86_64 | `codex-x86_64-apple-darwin.tar.gz` |
| Linux | x86_64 | `codex-x86_64-unknown-linux-musl.tar.gz` |
| Linux | arm64 | `codex-aarch64-unknown-linux-musl.tar.gz` |

Jedes Archiv enthält eine ausführbare Datei mit der Plattform im Namen, zum Beispiel `codex-x86_64-unknown-linux-musl`. Nach dem Entpacken kannst du sie in `codex` umbenennen.

### Anmeldung und Dokumentation

Führe `codex` aus und wähle **Sign in with ChatGPT**. Lies nach, [was in deinem ChatGPT-Tarif enthalten ist](https://help.openai.com/en/articles/11369540-codex-in-chatgpt), etwa bei Plus, Pro, Business, Edu oder Enterprise. Für einen API-Schlüssel sind [weitere Einstellungen erforderlich](https://developers.openai.com/codex/auth#sign-in-with-an-api-key).

- [Codex-Dokumentation](https://developers.openai.com/codex)
- [Mitwirken](docs/contributing.md)
- [Installation und Build](docs/install.md)
- [Open-Source-Fonds](docs/open-source-fund.md)
- [Apache-Lizenz 2.0](LICENSE)

[↑ Zurück zur englischen Fassung](#english)

</div>

</details>

<a name="fr"></a>

<details>
<summary><strong>Français · Ouvrir le guide en français</strong></summary>

<div dir="ltr" lang="fr">

## Codex Studio, version communautaire

Cette branche ajoute [un client local pour ordinateur et navigateur](studio/README.md#fr) à Codex. Elle corrige aussi l’annulation des requêtes dans les SDK [Python](sdk/python) et [TypeScript](sdk/typescript) et inclut les tests de régression correspondants. Studio et l’outil d’origine en ligne de commande sont deux programmes distincts.

[Versions pour ordinateur et Web](https://github.com/mohamadkheiry/codex/releases) · [Projet Android](https://github.com/mohamadkheiry/codex-android#fr) · [Versions Android](https://github.com/mohamadkheiry/codex-android/releases)

**[Programme d’installation Windows (x64)](https://github.com/mohamadkheiry/codex/releases/download/studio-v0.3.1/Codex-Studio-0.3.1-Setup-x64.exe)** · [Linux x64](https://github.com/mohamadkheiry/codex/releases/download/studio-v0.3.1/Codex-Studio-Linux-0.3.1-x64.zip) · [Web local](https://github.com/mohamadkheiry/codex/releases/download/studio-v0.3.1/Codex-Studio-Web-0.3.1.zip) · [APK Android (ARM64)](https://github.com/mohamadkheiry/codex-android/releases/download/v0.7.0/Codex-Studio-0.7.0-arm64.apk)

Notes de version · [Studio 0.3.1](https://github.com/mohamadkheiry/codex/releases/tag/studio-v0.3.1) · [Android 0.7.0](https://github.com/mohamadkheiry/codex-android/releases/tag/v0.7.0)

Les demandes de fusion sont les bienvenues. Lisez le [guide de contribution](docs/contributing.md) ou [comparez votre branche](https://github.com/mohamadkheiry/codex/compare/main...main?expand=1). Choisissez **compare across forks** puis la branche `main` du dépôt `mohamadkheiry/codex` comme destination.

![Studio en mode clair avec un projet local et une nouvelle conversation](studio/screenshot.png)

### Lancer Studio

Utilisez Node.js 22.12 ou ultérieur et connectez-vous dans Codex CLI. Exécutez ces commandes à la racine du dépôt.

```sh
cd studio
npm ci
npm run build
npm start
```

Ouvrez [l’application locale](http://127.0.0.1:4317) ou lancez Electron avec `npm run desktop`. Choisissez un dossier de confiance. Studio démarre en lecture seule (**Read only**). Pour autoriser les modifications, choisissez **Workspace write**. Vérifiez les demandes d’autorisation et les changements dans Git. Les messages, les pièces jointes et le contexte lu dans le projet peuvent être transmis à votre fournisseur de modèle. Gardez les secrets hors du projet et limitez l’accès au serveur Web à cet ordinateur.

### Changer de langue

Sur ordinateur ou dans le navigateur, ouvrez **Paramètres → Langue**. Sur Android, choisissez la langue avant de vous connecter ou dans le menu du compte. Les langues disponibles sont l’anglais, le persan, l’arabe, le turc, l’allemand et le français. Les liens en haut de ce fichier permettent de changer la langue du guide.

Les applications pour ordinateur et Android peuvent [partager une conversation par QR code](studio/LINK-DEVICES.md) sur un réseau privé de confiance. L’invité voit des extraits récents et les nouveaux messages. L’hôte approuve chaque demande et conserve les identifiants. Le navigateur ne gère pas l’association. Le [guide Android](https://github.com/mohamadkheiry/codex-android#fr) détaille l’installation, l’accès aux dossiers et les limites des commandes.

**Studio 0.5.0 + Android 0.6.0** · Pour Internet, les deux applications doivent être compilées avec [le même relais](studio/relay/). Les anciens téléchargements ci-dessus prennent uniquement en charge le réseau local. Sur des réseaux différents, sélectionnez **Internet** sur l’hôte. Pour une liaison directe, choisissez **Réseau local** et connectez les appareils au même Wi-Fi privé.

### Tester et traduire Studio

Après compilation, exécutez `npm test` et `node test/cli.mjs` dans `studio/`. Le test de la CLI utilise un service de test local. Le [guide de Studio](studio/README.md#fr) couvre les tests d’interface sur ordinateur et navigateur, la création de paquets et les limites.

Pour ajouter une langue à ce README, insérez un lien en haut du fichier et une nouvelle section `<details>` précédée d’une ancre unique. Adaptez `lang` et `dir` à la langue, tenez les commandes et les liens à jour et ajoutez un lien de retour vers `#english`.

## Codex CLI d’origine

Codex CLI est un assistant de programmation d’OpenAI qui fonctionne localement sur votre ordinateur. Pour VS Code, Cursor ou Windsurf, [installez-le dans votre éditeur](https://developers.openai.com/codex/ide). Lancez l’application officielle avec `codex app` ou ouvrez la [page de l’application](https://chatgpt.com/codex?app-landing-page=true). L’agent hébergé par OpenAI est disponible sur [Codex Web](https://chatgpt.com/codex).

### Installation sous macOS ou Linux

```shell
curl -fsSL https://chatgpt.com/codex/install.sh | sh
```

### Installation sous Windows

```shell
powershell -ExecutionPolicy ByPass -c "irm https://chatgpt.com/codex/install.ps1 | iex"
```

Les programmes d’installation autonomes utilisent d’abord `https://releases.openai.com/codex`. Si le téléchargement des métadonnées ou des fichiers échoue, ils passent à GitHub Releases. Pour utiliser directement GitHub, attribuez à `CODEX_INSTALLER_USE_RELEASES_OPENAI_COM` la valeur `false`, `0` ou `no`.

```shell
curl -fsSL https://chatgpt.com/codex/install.sh | CODEX_INSTALLER_USE_RELEASES_OPENAI_COM=false sh
```

```powershell
$env:CODEX_INSTALLER_USE_RELEASES_OPENAI_COM='false'; irm https://chatgpt.com/codex/install.ps1 | iex
```

Vous pouvez aussi installer Codex avec npm ou Homebrew en choisissant l’une de ces commandes.

```shell
npm install -g @openai/codex
```

```shell
brew install --cask codex
```

Lancez `codex` pour commencer. Pour une installation manuelle, choisissez l’archive adaptée dans la [dernière version officielle](https://github.com/openai/codex/releases/latest).

| Système | Processeur | Fichier |
| --- | --- | --- |
| macOS | Apple Silicon | `codex-aarch64-apple-darwin.tar.gz` |
| macOS | x86_64 | `codex-x86_64-apple-darwin.tar.gz` |
| Linux | x86_64 | `codex-x86_64-unknown-linux-musl.tar.gz` |
| Linux | arm64 | `codex-aarch64-unknown-linux-musl.tar.gz` |

Chaque archive contient un exécutable dont le nom précise la plateforme, par exemple `codex-x86_64-unknown-linux-musl`. Vous pouvez le renommer `codex` après extraction.

### Connexion et documentation

Exécutez `codex` puis choisissez **Sign in with ChatGPT**. Consultez [les fonctions comprises dans votre forfait](https://help.openai.com/en/articles/11369540-codex-in-chatgpt) Plus, Pro, Business, Edu ou Enterprise. L’utilisation d’une clé API demande une [configuration supplémentaire](https://developers.openai.com/codex/auth#sign-in-with-an-api-key).

- [Documentation de Codex](https://developers.openai.com/codex)
- [Contribuer](docs/contributing.md)
- [Installation et compilation](docs/install.md)
- [Fonds pour le logiciel libre](docs/open-source-fund.md)
- [Licence Apache 2.0](LICENSE)

[↑ Retour à la version anglaise](#english)

</div>

</details>
