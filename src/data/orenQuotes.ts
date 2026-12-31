import { CatMood, Language } from '../types/models';

export function computeOrenMood(budgetUsedPct: number, netPositive: boolean): CatMood {
  if (budgetUsedPct >= 90) return 'panic';
  if (budgetUsedPct >= 70) return 'curious';
  if (budgetUsedPct <= 45 && netPositive) return 'sultan';
  return 'chill';
}

export function getHomeOrenQuote(budgetUsedPct: number, lang: Language): { mood: CatMood; text: string } {
  if (budgetUsedPct >= 90) {
    return {
      mood: 'panic',
      text:
        lang === 'id'
          ? `WADUH! Budget udah ${budgetUsedPct}%! Rem dulu dong, dompet nangis nih!`
          : `WHOA! ${budgetUsedPct}% of budget used! Hit the brakes, your wallet's crying!`,
    };
  }
  if (budgetUsedPct >= 70) {
    return {
      mood: 'curious',
      text:
        lang === 'id'
          ? `Hmm… budget udah ${budgetUsedPct}% nih. Yakin mau jajan lagi?`
          : `Hmm… ${budgetUsedPct}% of budget spent. Sure about that extra treat?`,
    };
  }
  if (budgetUsedPct <= 45) {
    return {
      mood: 'sultan',
      text:
        lang === 'id'
          ? 'Sultan hemat! Cashflow adem banget, jatah whiskas aman!'
          : 'Savings legend! Cashflow is super chill, treats secured!',
    };
  }
  return {
    mood: 'chill',
    text:
      lang === 'id'
        ? 'Cashflow adem, mantap nih! Santai dulu~'
        : "Cashflow's chill, purr-fect pace so far~",
  };
}

export function getOrbMenuQuote(remainingPct: number, lang: Language): { mood: CatMood; text: string } {
  const clamped = Math.max(0, Math.min(100, Math.round(remainingPct)));
  if (clamped <= 15) {
    return {
      mood: 'panic',
      text:
        lang === 'id'
          ? `Bos! Sisa budget tinggal ${clamped}% nih, mode irit yuk!`
          : `Boss! Only ${clamped}% budget left — time for cozy saver mode!`,
    };
  }
  if (clamped <= 30) {
    return {
      mood: 'curious',
      text:
        lang === 'id'
          ? `Mau ngapain, Bos? Sisa budget ${clamped}%, tetap kalem ya!`
          : `What's the move? ${clamped}% budget left — keep it steady!`,
    };
  }
  return {
    mood: 'wink',
    text:
      lang === 'id'
        ? `Mau ngapain, Bos? Budget aman ${clamped}% nih!`
        : `What's the move, Boss? ${clamped}% budget left!`,
  };
}

export function getAnalyticsPeakQuote(
  peakDayName: string,
  peakAmountLabel: string,
  lang: Language
): { mood: CatMood; text: string } {
  if (!peakDayName) {
    return {
      mood: 'chill',
      text:
        lang === 'id'
          ? 'Minggu ini super irit! Kucing Oren bangga banget!'
          : 'Super thrifty week! Your Orange Cat is proud of you!',
    };
  }
  return {
    mood: 'curious',
    text:
      lang === 'id'
        ? `Heh! Hari ${peakDayName} jajan ${peakAmountLabel} tuh, rem dikit dong!`
        : `Hey! ${peakDayName} peaked at ${peakAmountLabel} — easy on the treats!`,
  };
}

export function getReactionQuote(
  event: 'expense_small' | 'expense_big' | 'income' | 'transfer' | 'goal' | 'bill' | 'poke',
  lang: Language,
  amountLabel?: string
): { mood: CatMood; text: string } {
  const pokeId = [
    'Meow~ Lagi rajin cek saldo ya? Bagus tuh!',
    'Jangan buka e-commerce jam 12 malam ya, Bos!',
    'Ingat, kopi tiap hari kerasa juga lho di akhir bulan~',
    'Elus boleh, asal tabungan ikut naik ya!',
  ];
  const pokeEn = [
    'Meow~ Checking your cashflow? Love the discipline!',
    'No midnight online shopping sprees, okay Boss?',
    'Small daily lattes add up — stay mindful~',
    'Pets accepted! Bonus points if you top up a goal!',
  ];

  switch (event) {
    case 'expense_big':
      return {
        mood: 'panic',
        text:
          lang === 'id'
            ? `WADUH! ${amountLabel ?? 'Lumayan besar'} nih! Habis ini mode hemat dulu ya!`
            : `WHOA! ${amountLabel ?? 'Big spend'}! Let's go easy for the rest of the day!`,
      };
    case 'expense_small':
      return {
        mood: 'chill',
        text:
          lang === 'id'
            ? `Tercatat ${amountLabel ?? ''}! Mantap, selalu disiplin catat ya~`
            : `Logged ${amountLabel ?? ''}! Nice habit keeping everything tracked~`,
      };
    case 'income':
      return {
        mood: 'sultan',
        text:
          lang === 'id'
            ? `Cuan masuk ${amountLabel ?? ''}! Jangan lupa sisihin ke Target ya!`
            : `Income in ${amountLabel ?? ''}! Don't forget to feed your savings goals!`,
      };
    case 'transfer':
      return {
        mood: 'wink',
        text:
          lang === 'id'
            ? 'Saldo berhasil dipindah! Rapi banget atur dompetnya~'
            : 'Transfer done! Keeping your wallets neat and tidy~',
      };
    case 'goal':
      return {
        mood: 'sultan',
        text:
          lang === 'id'
            ? 'Sultan hemat! Tabungan makin dekat ke target, bangga banget!'
            : 'Savings legend! Getting closer to your goal, purr-fect!',
      };
    case 'bill':
      return {
        mood: 'wink',
        text:
          lang === 'id'
            ? 'Tagihan beres tepat waktu! Hidup tenang, tidur nyenyak~'
            : 'Bill paid on time! Stress-free and cozy~',
      };
    case 'poke':
    default: {
      const pool = lang === 'id' ? pokeId : pokeEn;
      const pick = pool[Math.floor(Math.random() * pool.length)];
      return { mood: 'wink', text: pick };
    }
  }
}
