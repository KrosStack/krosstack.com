// Writes src/tegjyshi/hands.json with the engine of Te Gjyshi, so the page shows the cards that the app deals. Compile
// it against the engine module of the KrosSofra repository, then run it with the first day, how many days, and the file:
//   kotlinc -Xskip-metadata-version-check -cp "engine-jvm.jar;kotlinx-serialization-core-jvm.jar" tools/ExportTeGjyshi.kt -d export.jar
//   java -cp "export.jar;engine-jvm.jar;kotlinx-serialization-core-jvm.jar;kotlin-stdlib.jar" ExportTeGjyshiKt 2026-12-20 400 src/tegjyshi/hands.json
// It does what GameType.dealt and CardSet.inHand do in the app; the days in tests/tegjyshi.test.mjs prove it.
import be.krosstack.tegjyshi.engine.*
import java.io.File
import java.time.LocalDate

/** The cards of the person in the app, in the order in which the app shows them. */
private fun hand(kind: GameKind, day: Long): List<Card> {
    val chance = SeededRandom(day)
    return when (kind) {
        GameKind.MURLAN -> Murlan.start(MurlanRules(), chance).deal.hands[0].sortedBy(Combo::strength)
        GameKind.XING -> Xing.start(XingRules(), chance).deal.hands[0].sortedBy { it.rank }
        // An ace is worth one in spathi.
        GameKind.SPATHI -> Spathi.start(SpathiRules(), chance).deal.hands[0].sortedBy { if (it.rank == Rank.ACE) -1 else it.rank.ordinal }
        GameKind.KATESH -> Katesh.start(KateshRules(), chance).deal.hands[0].toList()
        GameKind.FIVE_HUNDRED -> FiveHundred.start(FiveHundredRules(), chance).deal.hands[0].toList()
    }
}

/** A card as on its corner, with the first letter of its suit: "10h", "Ks", and "bj" and "rj" for the jokers. */
private fun code(card: Card): String = when {
    card == Card.RED_JOKER -> "rj"
    card.isJoker -> "bj"
    else -> listOf("2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K", "A")[card.rank.ordinal] + card.suit.name.first().lowercase()
}

fun main(args: Array<String>) {
    val first = LocalDate.parse(args[0])
    val days = (0L until args[1].toLong()).joinToString(",\n", "[\n", "\n]\n") { i ->
        val date = first.plusDays(i)
        val day = date.toEpochDay()
        val kind = GameKind.entries[day.mod(GameKind.entries.size)]
        """{"date":"$date","game":"${kind.name.lowercase()}","cards":"${hand(kind, day).joinToString(" ", transform = ::code)}"}"""
    }
    File(args[2]).writeText(days)
}
