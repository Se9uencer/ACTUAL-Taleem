import { createClient } from "@/lib/supabase/server";
import type { Tables } from "@/types/supabase";

export type ClassRow = Tables<"classes">;

export type ClassWithStudentCount = ClassRow & {
  student_count: number;
  schools: { name: string } | null;
};

// Only the profile fields needed when listing students in a class.
export type ClassStudent = Pick<
  Tables<"profiles">,
  "id" | "email" | "first_name" | "last_name" | "grade" | "student_id"
>;

export async function getClassById(classId: string): Promise<ClassRow | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("classes")
    .select("*")
    .eq("id", classId)
    .single();

  if (error) return null;
  return data;
}

export async function getClassesForTeacher(
  teacherId: string
): Promise<ClassRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("classes")
    .select("*")
    .eq("teacher_id", teacherId)
    .order("created_at", { ascending: false });

  if (error) return [];
  return data ?? [];
}

/**
 * All classes for a teacher with student counts in a single batched query.
 * Replaces the N+1 Promise.all(map → getStudentCountForClass) in classes/page.tsx.
 * Throws on DB error.
 */
export async function getClassesWithStudentCounts(
  teacherId: string
): Promise<ClassWithStudentCount[]> {
  const supabase = await createClient();

  const [classesResult, enrollmentsResult] = await Promise.all([
    supabase
      .from("classes")
      .select("*, schools(name)")
      .eq("teacher_id", teacherId)
      .order("created_at", { ascending: false }),
    supabase
      .from("class_students")
      .select("class_id")
      .eq("enrollment_status", "active"),
  ]);

  if (classesResult.error)
    throw new Error(`Failed to load classes: ${classesResult.error.message}`);

  const countMap = (enrollmentsResult.data ?? []).reduce<Record<string, number>>(
    (acc, row) => {
      acc[row.class_id] = (acc[row.class_id] ?? 0) + 1;
      return acc;
    },
    {}
  );

  return (classesResult.data ?? []).map((c) => ({
    ...c,
    schools: Array.isArray(c.schools) ? c.schools[0] ?? null : c.schools,
    student_count: countMap[c.id] ?? 0,
  }));
}

export async function getStudentsInClass(
  classId: string
): Promise<ClassStudent[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("class_students")
    .select(
      "profiles!inner(id, email, first_name, last_name, grade, student_id)"
    )
    .eq("class_id", classId)
    .eq("enrollment_status", "active");

  if (error) return [];

  return (data ?? []).flatMap((row) => {
    const p = row.profiles;
    if (!p || Array.isArray(p)) return [];
    return [p as ClassStudent];
  });
}
