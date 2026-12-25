// Writes src/kroswoord/days.json with KrosWoord's own code, so the letters lie as in the app. Compile it together with
// the sources of the app's core module (core/src/main/kotlin in the KrosWoord repository), then run it with the first
// and the last puzzle number, the app's ladders.txt and the file to write:
//   kotlinc <core sources> tools/ExportKrosWoord.kt -include-runtime -d export.jar
//   java -jar export.jar 1 669 ladders.txt src/kroswoord/days.json
// Puzzle 1 is 14 December 2026. After the last ladder the app starts the list again, with the letters in another order.
import be.krosstack.kroswoord.core.*
import java.io.File
import java.security.MessageDigest

/** The same as `wordHash` in src/kroswoord/game.ts. */
private fun hash(text: String) = MessageDigest.getInstance("SHA-256").digest(text.toByteArray()).joinToString("") { "%02x".format(it) }.take(10)

fun main(args: Array<String>) {
    val (first, last, ladders, target) = args
    val book = LadderCodec.parse(File(ladders).readText())
    val days = (first.toInt()..last.toInt()).joinToString(",\n") { day ->
        val date = DailySchedule.dateOf(day)
        val ladder = DailySchedule.ladderFor(day, book)
        val steps = ladder.rungs.indices.joinToString(",") { i ->
            val tiles = Scrambler.tiles(ladder, i, DailySchedule.seedFor(day))
            val fresh = tiles.indexOfFirst { it.isNew }
            val hashes = ladder.rungs[i].accepted.map { hash("$date:$it") }.sorted().joinToString(",") { "\"$it\"" }
            """{"letters":"${tiles.joinToString("") { it.letter.toString() }}","fresh":${if (fresh < 0) "null" else fresh.toString()},"first":"${ladder.rungs[i].answer.first()}","accepted":[$hashes]}"""
        }
        """{"date":"$date","steps":[$steps]}"""
    }
    File(target).writeText("[\n$days\n]\n")
}
