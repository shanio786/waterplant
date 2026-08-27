# Water Plant Manager — Setup Guide (Devoria Tech)

Har naye customer ke liye yeh 4 marhale follow karein.

---

## 1) App banana (har customer ke liye alag build)

> Company ka naam app ke andar "pakka" hota hai, isliye har customer ke liye
> alag `.exe` banana zaroori hai.

1. **`company.config.json` edit karein** (`artifacts/water-plant/company.config.json`):
   ```json
   {
     "companyName": "Al-Noor Water Plant",
     "phone": "0300-1234567",
     "address": "Main Bazaar",
     "city": "Lahore",
     "footerNote": "Shukriya!",
     "devPassword": "apna-strong-password"
   }
   ```
   - `companyName`, `phone`, `address`, `city`, `footerNote` → yeh sab **bill/invoice** par aayega.
   - `devPassword` → aap ka master (Developer) login password. **Customer ko na dein.**
     Khaali chhoda to default `dev123` rahega.

2. **Build karein** (Windows par):
   ```
   cd artifacts/water-plant
   pnpm install          # sirf pehli dafa
   pnpm run electron:build:win
   ```

3. **Exe yahan milega:**
   ```
   artifacts/water-plant/dist-electron/Water Plant Manager.exe
   ```
   Yeh portable hai — install nahi hota, seedha chalta hai.

---

## 2) Customer ke computer par install

1. `Water Plant Manager.exe` ko ek folder mein rakh kar chalayein
   (masalan `D:\WaterPlant\`). Saath hi ek **`WaterPlantData`** folder ban jayega —
   yahan customer ka saara data + auto-backup rehta hai.
2. Pehli baar **Activation screen** aayegi jispe **Machine ID** likha hoga.

---

## 3) Activation code dena (Trial phir Lifetime)

1. Customer aap ko apna **Machine ID** bhejega (masalan `CC78-BA14-4F40-C7A9`).
2. Aap apne computer par code banayein:
   ```
   node gen-activation-code.js CC78-BA14-4F40-C7A9 trial      # 3 din ka trial
   node gen-activation-code.js CC78-BA14-4F40-C7A9 lifetime   # hamesha ke liye
   node gen-activation-code.js CC78-BA14-4F40-C7A9            # dono ek saath
   ```
3. Code customer ko dein → woh Activation screen par daal ke **Activate** karega.
4. **3 din baad** trial khatam → app dobara Activation maangega. Customer wahi
   (same) Machine ID bhejega → aap ab **lifetime** code dein.

> Trial cheating-proof hai: data folder delete/reinstall karne se trial reset
> nahi hota, aur system ka time peeche karne se bhi nahi.

---

## 4) Pehli dafa setup (aap, as Developer)

1. **Login:** username `dev`, password = jo aap ne `devPassword` mein diya
   (ya `dev123` agar khaali chhoda tha).
2. **Password change:** Settings → Users → apne `dev` ke aage 🔑 button →
   naya strong password. (Agar aap ne config mein pehle hi diya hai to yeh
   optional hai.)
3. **Customer ka account banayein:** Settings → Users → **Add User** →
   Role = **Admin** → customer ko username/password dein.
4. **Business Info** already aap ke config se set hai (bill par aayega).
   Customer (Admin) isay change **nahi** kar sakta.
5. Customer ko sirf **Admin** login dein. Aap `dev` apne paas rakhein.

---

## Roles (kaun kya kar sakta hai)

| Role | Kaun | Company name | Users/Settings |
|------|------|--------------|----------------|
| **Developer (`dev`)** | Aap / Devoria Tech | ✅ Badal sakta | ✅ Sab kuch |
| **Admin** | Customer (malik) | ❌ Nahi | ❌ Sirf Backup |
| **Store Manager** | Staff | ❌ Nahi | ❌ Jo aap allow karein |

---

## Backup

- **Auto-backup:** app rozana khud ek backup `WaterPlantData/backups/` mein
  bana deta hai (aakhri 14 rakhta hai).
- **Manual:** Settings → Backup & Restore → Download Backup.
- **Mashwara:** customer ko keh dein ke `WaterPlantData` folder kabhi kabhi
  USB ya cloud par copy kar lein — computer kharab hone par data mehfooz rahega.

---

## Zaroori baatein

- Har customer ke liye **naya build** (company name baked hoti hai).
- Har customer ka **`devPassword` alag** rakhein, customer ko kabhi na dein.
- `company.config.json` mein asli password likh kar **git par push na karein**
  agar repo doosron ke saath share hai (default file khaali password ke saath hai).
