import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { FinalizeScoreButton } from "@/components/examinations/finalize-score-button";
import { AdvanceResultButton, PublishAllButton } from "@/components/examinations/result-workflow-buttons";
import { getResultsForAssessment, getStudentAnswers, type Question } from "@/lib/examinations";
import { getStudentResult, getStudents } from "@/lib/students";

export async function ScoresSection({
  assessmentId,
  questions,
}: {
  assessmentId: string;
  questions: Question[];
}) {
  const answersByQuestion = await Promise.all(
    questions.map((question) => getStudentAnswers(question.public_id))
  );
  const results = (await getResultsForAssessment(assessmentId)) ?? [];
  const resultByStudent = new Map(results.map((result) => [result.student, result]));

  const studentIds = new Map<string, boolean>(); // student -> has any ungraded answer
  for (const answers of answersByQuestion) {
    for (const answer of answers ?? []) {
      const hasUngraded = answer.marks_awarded === null;
      studentIds.set(answer.student, (studentIds.get(answer.student) ?? false) || hasUngraded);
    }
  }

  // Scores entered without online answers still need publishing.
  for (const result of results) {
    if (!studentIds.has(result.student)) studentIds.set(result.student, false);
  }

  if (studentIds.size === 0) {
    return null;
  }

  const names = new Map(
    ((await getStudents()) ?? []).map((s) => [s.public_id, `${s.first_name} ${s.last_name}`])
  );
  await Promise.all(
    [...studentIds.keys()]
      .filter((id) => !names.has(id))
      .map(async (id) => {
        const found = await getStudentResult(id);
        if (found.status === "ok") names.set(id, `${found.data.first_name} ${found.data.last_name}`);
      })
  );
  const unpublished = results
    .filter((result) => result.status !== "published")
    .map((result) => ({ id: result.public_id, status: result.status }));

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div className="space-y-1.5">
          <CardTitle>Scores</CardTitle>
          <CardDescription>
            Finalizing sums a student&apos;s graded answers into their result. A score counts on report
            cards, and students see it, only once it is published.
          </CardDescription>
        </div>
        {unpublished.length > 0 && <PublishAllButton assessmentId={assessmentId} results={unpublished} />}
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Student</TableHead>
              <TableHead>Result</TableHead>
              <TableHead className="w-1" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {[...studentIds.entries()].map(([studentId, hasUngraded]) => {
              const result = resultByStudent.get(studentId);
              return (
                <TableRow key={studentId}>
                  <TableCell>{names.get(studentId) ?? `${studentId.slice(0, 8)}…`}</TableCell>
                  <TableCell>
                    {result ? (
                      <Badge variant="secondary">
                        {result.score} · {result.status}
                      </Badge>
                    ) : (
                      <span className="text-sm text-muted-foreground">Not finalized</span>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-2">
                      {hasUngraded ? (
                        <span className="text-xs text-muted-foreground">Grading incomplete</span>
                      ) : (
                        // Only a score nobody has submitted yet can be recalculated.
                        (!result || result.status === "entered") &&
                        answersByQuestion.some((a) => a?.some((x) => x.student === studentId)) && (
                          <FinalizeScoreButton assessmentId={assessmentId} studentId={studentId} />
                        )
                      )}
                      {result && (
                        <AdvanceResultButton
                          assessmentId={assessmentId}
                          resultId={result.public_id}
                          status={result.status}
                        />
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
