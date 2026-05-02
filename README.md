# connpass-notify

connpass の API と連携し、LINE (個チャ) におすすめイベント通知 / リマインド通知を送る Bot。
Google Apps Script (GAS) で動作する。

## 機能

| 機能 | エントリポイント | 起動方法 |
| --- | --- | --- |
| おすすめ通知 | `sendRecommend` | 時間ベーストリガー (3日に1回) |
| リマインド通知 | `sendReminder` | 時間ベーストリガー (毎日11時頃) |
| 登録/削除メッセージ受信 | `doPost` | LINE Webhook |

## 開発

```bash
npm install
npm run generate   # gassma 型生成 (src/generated/gassma/)
npm run build      # esbuild で dist/main.js を出力
npm run push       # clasp push で GAS にアップロード
npm run deploy     # build + push
```

## セットアップ手順 (初回)

### 1. スプレッドシートとシートの準備

GAS のスクリプトを container-bound で紐付けるスプレッドシートに、以下の3つのシートを作成し、1行目を以下のヘッダにする (id 列含む)。

#### `word_search` シート
| id | name | keyword |
| --- | --- | --- |
| (autoincrement) | TypeScript | AND |
| (autoincrement) | React | OR |

- `id`: 自動採番 (空欄のまま)
- `name`: 検索キーワード
- `keyword`: `AND` or `OR` (検索演算子)

#### `other_search` シート
| id | type | content |
| --- | --- | --- |
| (autoincrement) | prefecture | online |
| (autoincrement) | prefecture | tokyo |
| (autoincrement) | prefecture | ibraki |
| (autoincrement) | prefecture | saitama |
| (autoincrement) | prefecture | chiba |
| (autoincrement) | order | 2 |

- `type`: `prefecture` または `order`
- `content`: 値 (`prefecture` なら都道府県名、`order` なら 1/2/3)

#### `events` シート
| id | name | place | started_at | url |
| --- | --- | --- | --- | --- |
| (LINE 経由で登録) | | | | |

- LINE から「登録: <イベントID>」「削除: <イベントID>」で操作される。手動で書く必要なし。

### 2. PropertiesService の設定

GAS エディタの `プロジェクトの設定` → `スクリプトプロパティ` で以下を設定。

| キー | 値 |
| --- | --- |
| `CONNPASS_API_KEY` | connpass の API キー |
| `LINE_API_KEY` | LINE Messaging API のチャネルアクセストークン |
| `USER_ID` | 通知を送る相手の LINE userId |

### 3. clasp ログイン (初回のみ)

```bash
npx clasp login
```

`.clasp.json` の `scriptId` は本リポジトリで固定済み (連携するGASプロジェクトのID)。

### 4. デプロイ

```bash
npm run deploy
```

### 5. Web アプリとしてデプロイ (LINE Webhook 用)

GAS エディタの `デプロイ` → `新しいデプロイ` → 種類 `ウェブアプリ` → アクセス `全員` で公開し、URLを取得。
LINE Developers コンソールで Webhook URL に登録 → Webhook 利用を ON にする。

### 6. トリガー設定

GAS エディタを開き、関数 `setupTriggers` を 1 度だけ実行する。
（GAS UI のトリガー設定は「3日に1回」を選べないため、このスクリプトで一括登録する）

これで以下のトリガーが自動登録される。

- `sendRecommend`: 3日に1回・11時台
- `sendReminder`: 毎日・11時台

再実行しても重複は作らない (既存の同名トリガーを削除してから登録)。

## 仕様メモ

- **おすすめ通知**: `word_search` の各行ごとに connpass を検索し、結果をマージ。`events` シートに既登録のIDは除外する。
- **リマインド通知**: `events` シート登録分のうち、開催日 (JST) が当日/1日前/3日前/7日前に該当するものだけを通知。
- **Webhook 受信**: `登録: <数字>` / `削除: <数字>` のテキストにマッチした場合のみ反応 (全角コロンも可)。

## 構成

- TypeScript + esbuild + esbuild-gas-plugin
- GASsma (Prisma 風 ORM) でスプレッドシート操作
- clasp でデプロイ
