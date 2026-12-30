BEGIN;

CREATE TABLE public.mtc_membership_sync_queue (
    subscription_id uuid PRIMARY KEY,
    organisation_id uuid NOT NULL
        CHECK (
            organisation_id =
            '2c96d537-2be4-4917-8982-e7491300f15f'::uuid
        ),
    trigger_name text NOT NULL,
    status text NOT NULL DEFAULT 'pending'
        CHECK (
            status IN (
                'pending',
                'processing',
                'completed',
                'failed',
                'review_required'
            )
        ),
    generation bigint NOT NULL DEFAULT 1,
    attempts integer NOT NULL DEFAULT 0
        CHECK (attempts >= 0),
    next_attempt_at timestamptz DEFAULT now(),
    last_attempt_at timestamptz,
    claim_token uuid,
    completed_at timestamptz,
    last_error_code text,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.mtc_membership_sync_queue
ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.mtc_membership_sync_queue
FROM PUBLIC, anon, authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE
ON TABLE public.mtc_membership_sync_queue
TO service_role;

CREATE INDEX mtc_membership_sync_queue_due_idx
ON public.mtc_membership_sync_queue (
    next_attempt_at,
    created_at
)
WHERE status IN ('pending', 'failed');

CREATE INDEX mtc_membership_sync_queue_processing_idx
ON public.mtc_membership_sync_queue (
    last_attempt_at
)
WHERE status = 'processing';

CREATE INDEX mtc_membership_sync_queue_review_idx
ON public.mtc_membership_sync_queue (
    updated_at
)
WHERE status = 'review_required';

CREATE OR REPLACE FUNCTION public.mtc_enqueue_membership_sync(
    p_subscription_id uuid,
    p_trigger text
)
RETURNS void
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $function$
BEGIN
    IF p_subscription_id IS NULL
       OR p_trigger IS NULL
       OR length(trim(p_trigger)) = 0
       OR length(p_trigger) > 100
    THEN
        RAISE EXCEPTION 'Invalid membership sync request';
    END IF;

    INSERT INTO public.mtc_membership_sync_queue (
        subscription_id,
        organisation_id,
        trigger_name
    )
    VALUES (
        p_subscription_id,
        '2c96d537-2be4-4917-8982-e7491300f15f',
        p_trigger
    )
    ON CONFLICT (subscription_id)
    DO UPDATE SET
        trigger_name = EXCLUDED.trigger_name,
        generation =
            mtc_membership_sync_queue.generation + 1,
        status = 'pending',
        attempts = 0,
        next_attempt_at = now(),
        claim_token = NULL,
        completed_at = NULL,
        last_error_code = NULL,
        updated_at = now();
END;
$function$;

REVOKE ALL ON FUNCTION
public.mtc_enqueue_membership_sync(uuid, text)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
public.mtc_enqueue_membership_sync(uuid, text)
TO service_role;

CREATE OR REPLACE FUNCTION public.mtc_claim_membership_sync()
RETURNS SETOF public.mtc_membership_sync_queue
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $function$
BEGIN
    UPDATE public.mtc_membership_sync_queue
    SET
        status = 'review_required',
        claim_token = NULL,
        next_attempt_at = NULL,
        last_error_code = 'retry_limit_reached',
        updated_at = now()
    WHERE attempts >= 48
      AND (
          status IN ('pending', 'failed')
          OR (
              status = 'processing'
              AND last_attempt_at <
                  now() - interval '15 minutes'
          )
      );

    RETURN QUERY
    WITH candidate AS (
        SELECT q.subscription_id
        FROM public.mtc_membership_sync_queue q
        WHERE q.attempts < 48
          AND (
              (
                  q.status IN ('pending', 'failed')
                  AND q.next_attempt_at <= now()
              )
              OR (
                  q.status = 'processing'
                  AND q.last_attempt_at <
                      now() - interval '15 minutes'
              )
          )
        ORDER BY q.created_at
        LIMIT 1
        FOR UPDATE SKIP LOCKED
    )
    UPDATE public.mtc_membership_sync_queue q
    SET
        status = 'processing',
        attempts = q.attempts + 1,
        claim_token = gen_random_uuid(),
        last_attempt_at = now(),
        next_attempt_at = NULL,
        updated_at = now()
    FROM candidate
    WHERE q.subscription_id = candidate.subscription_id
    RETURNING q.*;
END;
$function$;

REVOKE ALL ON FUNCTION
public.mtc_claim_membership_sync()
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
public.mtc_claim_membership_sync()
TO service_role;

CREATE OR REPLACE FUNCTION public.mtc_finish_membership_sync(
    p_subscription_id uuid,
    p_generation bigint,
    p_claim_token uuid,
    p_success boolean
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $function$
DECLARE
    v_count integer;
BEGIN
    UPDATE public.mtc_membership_sync_queue
    SET
        status = CASE
            WHEN p_success THEN 'completed'
            WHEN attempts >= 48 THEN 'review_required'
            ELSE 'failed'
        END,
        completed_at = CASE
            WHEN p_success THEN now()
            ELSE NULL
        END,
        next_attempt_at = CASE
            WHEN p_success OR attempts >= 48 THEN NULL
            ELSE now() + make_interval(
                mins => LEAST(
                    120,
                    5 * power(
                        2,
                        LEAST(attempts - 1, 5)
                    )::integer
                )
            )
        END,
        last_error_code = CASE
            WHEN p_success THEN NULL
            ELSE 'membership_sync_unconfirmed'
        END,
        claim_token = NULL,
        updated_at = now()
    WHERE subscription_id = p_subscription_id
      AND generation = p_generation
      AND claim_token = p_claim_token
      AND status = 'processing';

    GET DIAGNOSTICS v_count = ROW_COUNT;

    RETURN v_count = 1;
END;
$function$;

REVOKE ALL ON FUNCTION
public.mtc_finish_membership_sync(
    uuid, bigint, uuid, boolean
)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
public.mtc_finish_membership_sync(
    uuid, bigint, uuid, boolean
)
TO service_role;

COMMIT;
