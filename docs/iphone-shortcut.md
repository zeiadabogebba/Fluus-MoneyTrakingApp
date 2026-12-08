# iPhone Shortcut: add spendings from Apple Pay and bank SMS

When you pay with the Telda card through Apple Pay, or a CIB or BDC (Telda InstaPay) SMS arrives, your iPhone asks three quick questions (amount, category, note) and sends the answer to Fluus. The spending shows up the next time you open the app.

| How you pay | What catches it | Account |
|---|---|---|
| Telda card, tap to pay | Apple Pay automation | BDC |
| CIB card (tap, swipe, online) | SMS automation ("تم خصم") | CIB |
| InstaPay from CIB, or into CIB | SMS automation ("لحظي") | CIB |
| InstaPay through Telda (BDC SMS), out or in | SMS automation ("لحظي") | BDC |
| InstaPay purchase from CIB ("عملية شراء لحظي") | SMS automation ("لحظي") | CIB |
| CIB ATM cash withdrawal | SMS automation ("تم سحب") | CIB |
| CIB card reversal / refund | SMS automation ("ضافة المعاملة") | CIB |

Money coming in gives you three kinds of choice:

- **＋ Da5l**: it's income.
- **↩ Food 1,200 · 28/11 · …**: it pays back a spending already in your log, like a friend sending their share of a bill you covered. The list shows your spendings from the last 60 days that are at least as big as what came in, newest first. The amount comes off that spending. If the spending was paid from your other account, Fluus also moves the money across, so both account totals stay right. Anything beyond the spending's amount is added as income.
- **↙ 7awel mn …**: it's a transfer from your other account.

A card reversal ("تم اضافة المعاملة من DiDi …") counts as money coming in. Spendings from the same merchant are listed first, so the one it reverses is usually at the top under ＋ Da5l.

An ATM withdrawal counts as money going out. If you keep an account named Cash (or كاش), the list offers **↗ 7awel le Cash** so the money moves there instead of counting as spent.

When you move money between CIB and BDC you get two messages. Pick "7awel" on the first one and the second is skipped on its own.

## 1. One-time setup

1. **Run the SQL.** Open your Supabase project → SQL Editor → paste all of [`supabase/phone-shortcut.sql`](../supabase/phone-shortcut.sql) → Run.
2. **Name your accounts.** In Fluus the account names must contain `CIB`, and `BDC` or `Telda` for the Telda one (Arabic works too: تيلدا). That's how a message finds its account. Anything that can't be matched goes to the default account.
3. **Turn it on.** In Fluus open Settings. You need to be signed in to cloud sync. Switch on **Shortcut el iPhone**, then choose which banks it covers with the **CIB** and **Telda (BDC)** switches. It's off by default. While it's off, or a bank is off, anything the Shortcut sends for it is ignored.
4. **Get your key.** In the same section, tap **Key el Shortcut**, then **Ensa5** to copy it. Treat it like a password: anyone with it can add entries to your Fluus. **Key gedid** replaces it, and the old one stops working.

## 2. The "Fluus" shortcut

In the Shortcuts app, tap **+**, name it `Fluus`, and add these actions in order. "Contents of URL" below always means the output of action 1, unless it says otherwise.

1. **Get Contents of URL**
   - URL: `https://vpigytwxunmyoqvwxcza.supabase.co/rest/v1/rpc/fluus_parse`
   - Method: `POST`
   - Headers: `apikey` = `sb_publishable_hkxzjS6woZETydrzFczHOw_48qVT-yV`
   - Request Body: `JSON`, with two Text fields:
     - `p_key` = your key
     - `p_text` = **Shortcut Input**
2. **Get Dictionary Value** `kind` from *Contents of URL*.
3. **If** *Dictionary Value* **is** `ignore` → **Stop This Shortcut** → **End If**.
4. **Get Dictionary Value** `amount` from *Contents of URL*.
5. **Ask for Input**: type Number. For the prompt, insert **Get Dictionary Value `prompt`** from *Contents of URL*. Default Answer: the `amount` value from action 4.
6. **Get Dictionary Value** `options` from *Contents of URL* → **Choose from List** (prompt: `El fe2a?`).
7. **Get Dictionary Value** `note` from *Contents of URL* → **Ask for Input**: type Text, prompt `Note`, default answer is that `note` value.
8. **Get Contents of URL** (a second one)
   - URL: `https://vpigytwxunmyoqvwxcza.supabase.co/rest/v1/rpc/fluus_add`
   - Method `POST`, same `apikey` header
   - Request Body `JSON`, all Text fields:
     - `p_key` = your key
     - `p_id` = **Get Dictionary Value `id`** from the first *Contents of URL*
     - `p_amount` = *Provided Input* from action 5
     - `p_choice` = *Chosen Item*
     - `p_note` = *Provided Input* from action 7
9. **Get Dictionary Value** `message` → **Show Notification**.

In the shortcut's settings (the ⓘ button), turn on **Receive input** and allow Text.

## 3. The automations

Shortcuts → Automation → **+**. For each one choose **Run Immediately** and turn off **Notify When Run**.

**A. Telda card tap to pay.** Trigger **Transaction** → Cards: only the **Telda** card in your Wallet. It goes into your BDC account.
- **Text**: `applepay|` then the *Amount* variable, `|`, then the *Merchant* variable. No spaces around the `|`.
- **Run Shortcut** `Fluus`, with the Text as input.

Leave the CIB card out of this one. Its SMS already covers it, and including it would ask you twice.

**B. InstaPay SMS.** Trigger **Message** → Message Contains `لحظي`.
- **Run Shortcut** `Fluus`, with the *Message* (its content) as input.

**C. CIB card SMS.** Trigger **Message** → Message Contains `تم خصم`. Same action as B.

**D. CIB ATM withdrawal.** Same as B, with Message Contains `تم سحب`.

**E. CIB card reversal.** Same as B, with Message Contains `ضافة المعاملة`. This matches both spellings, اضافة and إضافة.

## Android (MacroDroid)

The same Supabase functions work from Android. In MacroDroid, one macro does it all:

- **Triggers:** SMS Received from any number, one trigger for each of `لحظي`, `تم خصم`, `تم سحب` and `ضافة المعاملة`.
- **HTTP Request** POST to `…/rpc/fluus_parse`, header `apikey`, `application/json` body `{"p_key":"<key>","p_text":"{sms_message}"}`, block next actions, response saved in a string variable `body`.
- **JSON Parse** `body` → dictionary `r`.
- **If** `r[kind]` = `ignore` → **Cancel Macro Actions** → **End If**.
- **Set Variable** `amt` = `{lv=r[amount]}`, then `amt` with **User Prompt** (description `{lv=r[prompt]}`, display existing value).
- **Selection Dialog** from `r[options]` (Dictionary/Array values, show values), saved in `cat`.
- **Set Variable** `note` = `{lv=r[note]}`, then `note` with **User Prompt**.
- **HTTP Request** POST to `…/rpc/fluus_add` with body `{"p_key":"<key>","p_id":"{lv=r[id]}","p_amount":"{lv=amt}","p_choice":"{lv=cat}","p_note":"{lv=note}"}`, response in `body`.
- **JSON Parse** `body` → `r`, then **Display Notification** `{lv=r[message]}`.

Set MacroDroid's battery use to Unrestricted, or Samsung stops it in the background.

## Good to know

- **Fluus doesn't need to be open.** Entries wait in Supabase and get added when you next open the app, or come back to it. A message says how many came in.
- **Missed a pop-up?** iOS closes a Shortcut's questions when the phone locks, and can drop some when several arrive together. Every message is saved before its pop-up appears, so the ones you didn't answer are waiting as a stack when you open Fluus, oldest first. They stay until you save them or tap **Mesh 3ayez**.
- **Each bank message is only asked about once**, matched by its reference number. A message with no amount is ignored silently.
- **"✕ Mesh 3ayez"** drops the entry. Use it for anything you don't want counted.
- **Wording changes:** if a bank changes its SMS wording and stops being recognised, only the SQL needs updating. The shortcut stays the same.
- **Pop-ups:** on some iOS versions a shortcut that asks questions starts with a notification you tap, instead of opening the questions right away.
