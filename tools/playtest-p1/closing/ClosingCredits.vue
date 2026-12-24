<template>
  <div class="credits">
    <section v-for="(groups, column) in columns" :key="column">
      <template v-for="group in groups" :key="group">
        <h3 v-if="ui[group]">{{ ui[group] }}</h3>
        <dl :class="{ playful: group === 'cast' }">
          <div v-for="{ role, name } in credits[group]" :key="role.en"><dt>{{ role[playtest.lang] }}</dt><dd>{{ name[playtest.lang] }}</dd></div>
        </dl>
      </template>
    </section>
  </div>
</template>

<script>
import closing from './closing.json';

/** Page 2 of the closing screen: who had a part in it. */
export default {
  name: 'ClosingCredits',
  inject: ['playtest'],
  data: () => ({ credits: closing.credits, columns: [['cast'], ['makers'], ['tools', 'thanks']] }),
  computed: { ui() { return closing.ui[this.playtest.lang]; } },
};
</script>

<style scoped>
.credits { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 1.4em; }
section {
  display: flex; flex-direction: column; justify-content: center; gap: .6em; min-width: 0; min-height: 0; padding: .9em 1em; text-align: center;
  border: 1px solid #456b69; border-radius: .7em; background: #112931;
}
h3 { color: #b6f3e5; font-size: 1.12em; font-weight: 700; line-height: 1.2; }
dl { display: grid; gap: .6em; }
dl + h3 { margin-top: .5em; }
dt { color: #a9c5be; font-size: .86em; line-height: 1.2; }
dd { font-weight: 700; line-height: 1.25; text-wrap: balance; }
.playful dd { color: #ffda92; font-family: var(--theme-font-display); font-size: 1.12em; }
@media (min-height: 561px) {
  .credits { font-size: 1.15em; }
  dl { gap: .9em; }
  dl + h3 { margin-top: 1em; }
}
</style>
