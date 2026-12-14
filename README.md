# pstack-orca

[Lauren Tan（poteto）の pstack](https://github.com/cursor/plugins/tree/main/pstack) は、実装の進め方やレビューの判断基準をまとめたスキル集です。
この Fork では [Orca](https://github.com/stablyai/orca) 上で、作業ごとにエージェントとモデルを選べます。
たとえば **Claude Code に実装を、Codex にレビューを**任せ、両者の見解が割れた箇所だけ Antigravity に検証を依頼できます。

[Tauri-EPO の Orca 移植版](https://github.com/Tauri-EPO/pstack-orca) が提供する 66 スキルに、計画、再発防止、別の AI によるレビュー、決定事項の記録を加えました。
[全 70 スキル](tree/skills/)のうち、普段の入口は [`poteto-mode`](tree/skills/poteto-mode/SKILL.md)、使い方に迷ったときは [`poteto-help`](tree/skills/poteto-help/SKILL.md) です。

[何を置き換えたか](#orca-で置き換えたもの)　/　[独自のスキル](#この-fork-で加えた-4-つのスキル)　/　[導入](#インストール)　/　[モデル設定](#役割ごとにモデルを選ぶ)　/　[PR の例](#pr-に-bot-の指摘が来たら)　/　[更新と削除](#更新と削除)

## Orca で置き換えたもの

たとえば「この差分を別のモデルにもレビューして」と頼むと、相談中のエージェントが対象の差分を絞り、Orca が別のエージェントを起動します。
このように、依頼を受けて成果を返すエージェントを **ワーカー** と呼びます。
レビューが終わると、相談中のエージェントが指摘をコードと照合して報告します。

| 作業 | Cursor 版の仕組み | Orca での動作 |
| --- | --- | --- |
| コードの検索、読み取り | 調査用の `Task` | 相談中のエージェントか、そのエージェントの調査機能が担当 |
| 実装、レビュー、候補の採点 | 成果物を返す `Task` | `orca orchestration worker-start` で担当を起動し、`worker_done` の通知で作業を再開 |
| 画面の確認 | `control-ui` | リポジトリの検証スキルを優先。指定がなければ Web は Orca ブラウザ、ネイティブ画面は `orca-computer-use` |
| CLI の動作確認 | `control-cli` | リポジトリの検証スキルを優先。指定がなければ Orca ターミナルで入力し、出力を確認 |
| PR の作成、レビューの確認 | Cursor 内蔵の PR 操作 | GitHub では `gh` を使用。投稿済みの Bot の指摘も確認できる |
| モデルの割り当て | `~/.cursor/rules/pstack-models.mdc` | `~/.pstack-orca/pstack-models.md` に役割別の設定を保存 |
| 繰り返し実行 | `/loop` | 実行元に同等の機能があれば使い、なければ今回の結果と続行方法を報告 |

Cursor Automations、Bugbot の起動や設定、Cursor のクラウドエージェント自体が必要な工程は、理由を示してスキップします。
どの処理をどこに任せるかは、各スキルが読み込む [Orca 用の対応表](adapter/orca.md)で確認できます。

## この Fork で加えた 4 つのスキル

以下の例は Codex 用です。
Claude Code と Antigravity（agy）では、先頭の `$` を `/` に替えてください。

| こんなとき | 依頼の例 | 返ってくるもの |
| --- | --- | --- |
| API とアプリの変更順を決めたい | [`$engineering-lead`](extensions/skills/engineering-lead/SKILL.md) 注文履歴に配送予定日を追加したい。旧アプリも動くように作業を分けて | リポジトリ別の作業、依存関係、公開順、確認方法。PR の URL を渡せば、その時点の CI やレビュー状況も確認 |
| 同じ種類の不具合を繰り返している | [`$samwise`](extensions/skills/samwise/SKILL.md) 直近の変更から、繰り返した不具合と再発を防ぐ方法を一つ挙げて | 独立した事例が 2 件以上あれば、根拠と再発防止案。対象をリポジトリだけに絞ると、マージを除く直近 10 コミットを調査 |
| 見落としが心配な差分がある | [`$challenge-review`](extensions/skills/challenge-review/SKILL.md) この差分で注文が二重に確定しないか、別の提供元のモデルにも確認を頼んで | 最初の結論を伏せて依頼したレビューと、自分の調査を照合した結果。コードの編集や PR への投稿は行わない |
| 次のセッションでも判断の理由を知りたい | [`$project-memory`](extensions/skills/project-memory/SKILL.md) 配送予定日が未定のときの表示について、以前の決定と理由を探して | 同じ作業ディレクトリで保存した決定、理由、出典。新規保存の前には文面を確認 |

4 つとも必要なときに呼び出せます。
スキルを導入しただけで Bot が常駐したり、会話履歴を収集したりすることはありません。

<details>
<summary>Engineering Lead と Samwise を Orca Bot として使う</summary>

通常のチャットで上のスキルを呼び出すだけなら、Bot の登録は不要です。
Orca の Bot チャットから繰り返し依頼したい場合は、まずリポジトリのルートで作成内容を確認します。

```sh
node scripts/offer-bot.mjs engineering-lead
node scripts/offer-bot.mjs samwise
```

登録する場合は、スキルを導入したマシンの既存の Orca Bot チャットで、選んだコマンドの末尾に `--offer` を付けて実行します。
表示されたカードを所有者が承認すると、依頼に応じて報告する Bot を作成できます。
定期監視、PR への投稿、自動マージは設定されません。

Bot が手元のスキルを読めない場合は、作業中のチャットから直接スキルを使ってください。
リモートの Bot にローカルパス、認証情報、プロジェクトの中身を渡さないでください。

</details>

<details>
<summary>決定事項の保存先と削除方法</summary>

`project-memory` は作業ディレクトリの実体パスごとに記録を分けます。
複数リポジトリにまたがる判断を残すときは、保存時と検索時に同じ親ディレクトリを指定してください。

保存先は `~/.local/share/pstack-orca/decisions/<作業ディレクトリのハッシュ>/` です。
記録は平文の JSON で、秘密情報を自動で伏せる機能はありません。
保存前に内容を確認し、削除する場合は保存時に表示されたファイルを指定してください。

</details>

## インストール

Node.js 20 以上と、Orca で使うエージェントを用意します。
次の例では Claude Code、Codex、Antigravity を選びます。
使わないエージェントの `--agent` は省けます。

```sh
git clone https://github.com/morita-daiki-mt/pstack-orca.git
cd pstack-orca
node scripts/place.mjs install --agent claude --agent codex --agent antigravity --dry-run
```

対象を確認し、同じディレクトリでインストールと診断を実行します。

```sh
node scripts/place.mjs install --agent claude --agent codex --agent antigravity
node scripts/doctor.mjs --home "$HOME"
```

新しいセッションで [`$setup-pstack`](tree/skills/setup-pstack/SKILL.md) を実行し、使うエージェントとモデルを選びます。
最初の依頼では、対象と完了条件を一緒に伝えると結果を確認しやすくなります。

```text
$poteto-mode 注文履歴で配送予定日が未定のときに空欄になる原因を調べて。
「未定」と表示する最小の変更と、日付がある注文でも表示が崩れない確認方法を提案して。
まだファイルは変更しないで。
```

### 既存のスキルはどうなるか

本体は `~/.pstack-orca/` に 1 部だけ置きます。
各エージェントのスキルフォルダには、本体の読み込み先を記した短い `SKILL.md` と管理用の `.pstack-orca.json` を配置します。

| エージェント | スキルの配置先 |
| --- | --- |
| Claude Code | `~/.claude/skills/` |
| Codex | `~/.agents/skills/` |
| Antigravity | `~/.gemini/config/skills/` |
| Cursor | `~/.cursor/skills/` |
| Grok | `~/.grok/skills/` |

インストーラーは、そのエージェントのホームディレクトリが存在する場合にだけ配置します。
自分で作成した同名フォルダやシンボリックリンクは上書きしません。
pstack 版に切り替える場合は、既存のスキルを読み込み対象外の場所に退避してから再インストールしてください。

<details>
<summary>Orca プラグインとして導入する場合</summary>

上の CLI 手順と同じ場所を管理するため、導入方法は一つに絞ってください。
プラグインはローカルでコードを実行します。

```sh
orca plugin install morita-daiki-mt/pstack-orca
```

Orca で承認し、コマンドパレットから **pstack: Install or update skills for my agents** を実行します。
配置先はステータスバーの **pstack** から確認できます。

プラグインは起動時に同梱版と導入済みの版を比較し、必要に応じて導入済みのエージェントを更新します。
削除するときは **pstack: Remove skills from my agents** を使います。

</details>

## 役割ごとにモデルを選ぶ

たとえば、実装とバグ修正は Claude Code、判断や文章作成は Codex に任せる場合、モデル設定は次のようになります。
各行には役割名に続けて、エージェント名、モデル ID、推論の強さ（effort）を記入します。

```text
feature, refactoring: claude claude-opus-5-5 high
bug-fix: claude claude-opus-5-5 high
judgment and prose: codex gpt-6.3-astra high
arena runners: claude claude-opus-5-5 high, codex gpt-6.3-astra high
arena cross-judge pool: antigravity gemini-4-hydrogen high
interrogate reviewers: codex gpt-6.3-astra high, claude claude-opus-5-5 high, antigravity gemini-4-hydrogen high
```

この例で [`arena`](tree/skills/arena/SKILL.md) を使うと、Claude Code と Codex がそれぞれ案を作り、Antigravity が候補を評価します。
一つの変更を複数の観点から検証したい場合は、[`interrogate`](tree/skills/interrogate/SKILL.md) に 3 者を指定できます。

設定は役割ごとに、所有者が承認した作業ルートの `.pstack/pstack-models.md`、共通の `~/.pstack-orca/pstack-models.md`、スキルの既定値の順で決まります。
たとえばプロジェクト側に審判の 1 行だけを書くと、それ以外の役割には共通設定が使われます。

- モデル ID と effort は環境によって異なります。`orca agent models --agent codex --json` などで確認してください。エージェント名だけなら、そのエージェントの設定に従います。
- `poteto-mode` では、レビューなどのパネルを除き、作業の難度に応じて effort を調整します。設定は委任先を選ぶ基準で、開いているチャットのモデルは変わりません。
- モデルの指定だけでは、別の提供元へのコード共有や作業の委任、worktree の作成は許可されません。読み取り専用の依頼も OS による書き込み制限ではないため、作業前後の差分を確認します。

## PR に Bot の指摘が来たら

[`poteto-mode`](tree/skills/poteto-mode/SKILL.md) には、PR の状態を確認して必要な対応を進める **[Babysit](tree/skills/poteto-mode/playbooks/babysit.md)** という手順があります。
GitHub の状態確認には認証済みの GitHub CLI（`gh`）と、[監視スクリプト](tree/skills/poteto-mode/scripts/watch-pr/watch-pr)を実行する Bun が必要です。
スクリプトは初回実行時に `bun install --frozen-lockfile` で依存パッケージを導入します。

| 目的 | モード | どこまで進めるか |
| --- | --- | --- |
| 状況を知りたい | `check` | CI、競合、レビューの状態を一度確認して報告 |
| 行ごとのレビューに対応したい | `threads-only` | レビュースレッドに絞って対応 |
| マージできる状態まで進めたい | `drive` | レビュー対応と CI の確認を繰り返し、人の判断が必要な箇所で停止。マージには別途指示が必要 |

Bot が複数の指摘を **PR 全体への通常コメント** にまとめることもあります。
この場合は行ごとのレビュースレッドだけを調べると見落とすため、コメントの URL も渡します。

```text
$poteto-mode PR #123 を Babysit の check で確認して。
加えて、次の通常コメントを開いて各指摘を最新のコードとテストに照らして。
<コメントのURL>
修正が必要、対応不要、要相談に分けて、根拠と利用者への影響を一言ずつ教えて。
まだ修正、返信、push、マージはしないで。
```

たとえば「再送すると注文が重複する」という指摘なら、同じリクエストを 2 回送ったときに、注文が何件作られるかを調べます。
重複しないと判断する場合も、どの制約やテストが根拠になるかを確認します。
課金や個人情報に関わる判断は [Bot の指摘を扱う基準](tree/skills/poteto-mode/references/bugbot-triage.md)に沿って相談します。

方針が決まったら、同じチャットで対象と許可する操作を指定します。

```text
$poteto-mode PR #123 を Babysit の drive で進めて。
合意した指摘だけ修正し、関連テストを通してから push して CI を確認して。
新しい仕様判断、レビューへの返信、マージは私に確認して。
```

## 更新と削除

[週次チェック](.github/workflows/weekly-upstream.yml)は、この Fork で毎週月曜の日本時間 9 時 17 分に実行する設定です。
移植元または同梱スキルに更新候補があれば、確認用のブランチと比較リンクを用意します。
[別の Orca 移植版](https://github.com/posaune0423/pstack-orca)については、レビュー済みの版との差分リンクだけを出します。
この処理で `main` や手元のインストールが自動更新されることはありません。

CLI で導入した場合は、取り込む変更を確認してから、このリポジトリで更新します。

```sh
git pull --ff-only
node scripts/place.mjs status
node scripts/place.mjs install --agent claude --agent codex --agent antigravity
node scripts/doctor.mjs --home "$HOME"
```

`install` の `--agent` は新しく導入する対象を絞ります。
本体を共有しているため、すでに導入済みのエージェントは指定から外しても更新されます。
更新後は新しいセッションを開いてください。

Codex からだけ外す場合は、次のように対象を指定します。

```sh
node scripts/place.mjs uninstall --agent codex --dry-run
node scripts/place.mjs uninstall --agent codex
```

全エージェントから外すときは `--agent codex` を省きます。
共通のモデル設定は削除後も残ります。

<details>
<summary>スキルを変更して配布用のファイルを再生成する</summary>

変更する場所は、独自スキルなら [extensions/skills/](extensions/skills/)、Orca への読み替えなら [adapter/orca.md](adapter/orca.md) です。
[tree/](tree/) は生成物なので、直接編集すると再生成時に変更が消えます。

[tree/VERSION](tree/VERSION) に記録された `cursor/plugins` と `mattpocock/skills` のコミットをそれぞれ隣のディレクトリに用意した場合、次の手順で再生成と検証ができます。

```sh
node scripts/build-tree.mjs ../plugins ../skills
node scripts/build-tree.mjs ../plugins ../skills --check
node --test test
```

配置処理を変更するときは、[検証手順](.agents/skills/verify-pstack-orca/SKILL.md)に沿って一時ホームで確認します。

</details>

## 出典とライセンス

このリポジトリはコミュニティによる非公式の Fork です。
pstack に加えて、[Cursor の cursor-team-kit](https://github.com/cursor/plugins/tree/main/cursor-team-kit) から `deslop` を、[Matt Pocock のスキル集](https://github.com/mattpocock/skills)から `grilling`、`diagnosing-bugs`、`writing-for-agents`、`research`、`wizard` を同梱しています。

独自スキルの用途は [posaune0423 版](https://github.com/posaune0423/pstack-orca)も参考にしました。
同版の Bot 設定、記憶データ、収集処理、インストーラーは同梱していません。
変更範囲と著作権表示は [NOTICE.md](NOTICE.md)、利用条件は [MIT ライセンス](LICENSE)を参照してください。
